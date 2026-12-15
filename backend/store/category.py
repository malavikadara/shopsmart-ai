from rest_framework import serializers
from django.utils.text import slugify
from .models import Category

class CategorySerializer(serializers.ModelSerializer):
    slug = serializers.SlugField(required=False)

    class Meta:
        model = Category
        fields = "__all__"

    def create(self, validated_data):
        if not validated_data.get("slug"):
            validated_data["slug"] = slugify(validated_data["name"])
        else:
            validated_data["slug"] = slugify(validated_data["slug"])
        return super().create(validated_data)