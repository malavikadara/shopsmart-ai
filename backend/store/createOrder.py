from rest_framework import serializers
from .createOrderItem import CreateOrderItemSerializer

class CreateOrderSerializer(serializers.Serializer):
    shipping_address = serializers.CharField()
    items = CreateOrderItemSerializer(many=True)
    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one item is required")
        return value
