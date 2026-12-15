from rest_framework import serializers
from .models import Product

class ProductSerializer(serializers.ModelSerializer):
    category_name=serializers.CharField(source="category.name",read_only=True)
    class Meta:
        model=Product
        fields="__all__"
        extra_kwargs = {
            "image_url": {"required": False, "allow_blank": True, "allow_null": True},
            "description": {"required": False, "allow_blank": True},
            "stock": {"required": False},
        }