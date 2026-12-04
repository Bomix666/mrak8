from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.catalog.models import Category, Collection, Product, ProductImage


VARIANTS = (
    ('black', 'Чёрная'),
    ('light', 'Светлая'),
    ('camo', 'Песочный камуфляж'),
    ('leopard', 'Графитовый леопард'),
)


class Command(BaseCommand):
    help = 'Load the MRAK8 hat previews in a local demo database (one demo unit per colour).'

    @transaction.atomic
    def handle(self, *args, **options):
        database = settings.DATABASES['default']
        if not settings.DEBUG or database['ENGINE'] != 'django.db.backends.sqlite3' or settings.SHOP_CURRENCY != 'RUB':
            raise CommandError('Preview seeding requires DEBUG, local SQLite and SHOP_CURRENCY=RUB.')

        sources = Path(settings.BASE_DIR) / 'seed_media' / 'hats'
        category, _ = Category.objects.get_or_create(slug='hats', defaults={'name': 'Шапки', 'one_size': True})
        collection, _ = Collection.objects.get_or_create(slug='four-seasones', defaults={'name': 'FOUR SEASONES'})
        for index, (variant, colour) in enumerate(VARIANTS, 1):
            title = f'Шапка MRAK8 — {colour.lower()}'
            product, created = Product.objects.get_or_create(
                slug=f'mrak8-beanie-{variant}',
                defaults={
                    'category': category, 'collection': collection, 'name': title, 'color': colour,
                    'code': f'HAT.{index:03}', 'sku': f'MRAK8-HAT-{variant.upper()}',
                    'price': Decimal('1990.00'), 'status': 'active', 'shipping_note': '',
                    'description': 'Вязаная шапка MRAK8. На изображениях показана визуализация модели. Корзина доступна для теста.',
                },
            )
            if not created:
                continue
            product.inventory.update_or_create(size='OS', defaults={'quantity': 1})
            for angle in ('front', 'back'):
                path = sources / f'{variant}-rail-{angle}.webp'
                with path.open('rb') as image:
                    getattr(product, f'cutout_{angle}').save(path.name, File(image), save=False)
            product.save()
            for order, angle in enumerate(('front', 'detail')):
                path = sources / f'{variant}-{angle}.webp'
                with path.open('rb') as image:
                    ProductImage.objects.create(
                        product=product, image=File(image, name=path.name), angle=angle, order=order,
                        alt_text=f'{title}, визуализация',
                    )
            self.stdout.write(product.get_absolute_url())
