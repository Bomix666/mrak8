from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from rest_framework.views import APIView

from apps.customers.notifications import send_order_confirmation
from apps.payments.services import PaymentService

from .models import Order
from .serializers import OrderCreateSerializer, OrderLookupSerializer, OrderStatusSerializer


@method_decorator(never_cache, name='dispatch')
class OrderCreateView(APIView):
    """
    POST /api/orders/

    Creates the order (guest checkout is fully supported — no account
    required), then asks PaymentService to open a payment with whichever
    provider is configured, and returns the order + where to send the
    shopper to pay. Stock is validated here but only decremented once the
    payment provider confirms payment (webhook) — see apps.payments.
    """

    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle, ScopedRateThrottle]
    throttle_scope = 'order_create'

    @transaction.atomic
    def post(self, request):
        provider = PaymentService.get_provider()
        if not provider.checkout_available:
            return Response({'detail': 'Оформление заказов пока недоступно.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        serializer = OrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()

        payment_result = provider.create_payment(order)
        transaction.on_commit(lambda: send_order_confirmation(order))

        return Response(
            {
                'order': OrderStatusSerializer(order).data,
                'payment': payment_result,
            },
            status=status.HTTP_201_CREATED,
        )


@method_decorator(never_cache, name='dispatch')
class OrderStatusView(APIView):
    """Authenticated owners use GET. Guests provide their email in a POST body."""

    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle, ScopedRateThrottle]
    throttle_scope = 'order_lookup'

    def get(self, request, order_number):
        if not request.user.is_authenticated:
            return self.not_found()
        order = get_object_or_404(Order, order_number=order_number, customer__user=request.user)
        return Response(OrderStatusSerializer(order).data)

    def post(self, request, order_number):
        lookup = OrderLookupSerializer(data=request.data)
        if not lookup.is_valid():
            return self.not_found()
        order = Order.objects.filter(
            order_number=order_number, customer__isnull=True, guest_email__iexact=lookup.validated_data['email'],
        ).first()
        if order is None:
            return self.not_found()
        return Response(OrderStatusSerializer(order).data)

    @staticmethod
    def not_found():
        return Response({'detail': 'Заказ не найден.'}, status=status.HTTP_404_NOT_FOUND)
