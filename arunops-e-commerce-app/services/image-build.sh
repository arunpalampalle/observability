for d in ../services/*; do
  name=$(basename "$d")

  [[ "$name" == "frontend" || "$name" == "wishlist-service" ]] && continue

  docker tag "arunops-$name:1.0.0" \
  "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/arunops-dev-$name:1.0.0"

  docker push \
  "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/arunops-dev-$name:1.0.0"
done
