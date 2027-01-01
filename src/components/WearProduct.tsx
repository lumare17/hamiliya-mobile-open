import { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Tap, Type } from "../ui/components";
import { colors as c, fonts as f } from "../ui/theme";
import { featuredWearProduct, wearProducts } from "../content/wear";

export function WearProduct() {
  const params = useLocalSearchParams<{ product?: string }>();
  const [product, setProduct] = useState(featuredWearProduct);
  const [photo, setPhoto] = useState(0);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const selected = wearProducts.find((item) => item.id === params.product);
    setProduct(selected ?? featuredWearProduct);
    setPhoto(0);
    setError(false);
  }, [params.product]);
  const photos = [product.image, ...(product.additionalImages ?? [])];
  const openProduct = async () => {
    if (opening) return;
    setError(false);
    setOpening(true);
    try {
      // Explicitly authorised exception: open this precise product for ordering.
      await Linking.openURL(product.url);
    } catch {
      setError(true);
    } finally {
      setOpening(false);
    }
  };

  return (
    <View>
      <View style={s.heading}>
        <Type accessibilityRole="header" style={s.title}>
          {product.title}
        </Type>
        <Type style={s.color}>{product.color}</Type>
      </View>
      <Image
        key={product.id}
        source={photos[photo] ?? photos[0]}
        contentFit="contain"
        accessibilityLabel={product.officialName}
        style={s.photo}
      />
      {photos.length > 1 && (
        <View style={s.thumbs}>
          {photos.map((source, index) => (
            <Tap
              key={index}
              selected={photo === index}
              label={`Фото ${index + 1}: ${product.title}`}
              onPress={() => setPhoto(index)}
            >
              <Image
                source={source}
                contentFit="contain"
                style={[s.thumb, photo === index && s.selectedThumb]}
              />
            </Tap>
          ))}
        </View>
      )}
      <Type style={s.description}>{product.description}</Type>
      <View style={s.sizes}>
        <Type style={s.sizeLabel}>Размеры</Type>
        <View style={s.sizeValues}>
          {product.sizes.map((size) => (
            <View key={size} style={s.size}>
              <Type style={s.sizeText}>{size}</Type>
            </View>
          ))}
        </View>
      </View>
      <View style={s.purchase}>
        <Button
          icon="external"
          disabled={opening}
          onPress={() => void openProduct()}
        >
          {opening ? "Открываем…" : "Выбрать размер и заказать"}
        </Button>
        <Type style={s.note}>
          Размер, наличие и итоговую стоимость вы выберете на сайте HAMILIYA.
        </Type>
        {error && (
          <View accessibilityRole="alert" style={s.error}>
            <Type style={s.errorText}>
              Не удалось открыть карточку. Проверьте подключение и попробуйте
              ещё раз.
            </Type>
          </View>
        )}
      </View>
      <View style={s.source}>
        <Type style={s.sourceText}>
          Магазин HAMILIYA · артикул {product.sku}
        </Type>
      </View>
      <Type accessibilityRole="header" style={s.collectionTitle}>
        Ещё из коллекции
      </Type>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.collection}
      >
        {wearProducts
          .filter((item) => item.id !== product.id)
          .map((item) => (
            <Tap
              key={item.id}
              label={`Посмотреть ${item.title}`}
              onPress={() =>
                router.push({
                  pathname: "/project/[id]",
                  params: { id: "wear", product: item.id },
                })
              }
            >
              <View style={s.productCard}>
                <Image
                  source={item.image}
                  contentFit="contain"
                  style={s.productImage}
                />
                <Type style={s.productTitle}>{item.title}</Type>
                <Type style={s.color}>{item.color}</Type>
              </View>
            </Tap>
          ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  loading: { minHeight: 280, justifyContent: "center", alignItems: "center" },
  day: { gap: 6, paddingTop: 4, paddingBottom: 18 },
  date: { fontSize: 13, lineHeight: 21, color: c.muted },
  photo: {
    width: "100%",
    aspectRatio: 0.9,
    backgroundColor: c.white,
    borderRadius: 12,
  },
  heading: { marginTop: 4, marginBottom: 18 },
  thumbs: { flexDirection: "row", gap: 12, marginTop: 12 },
  thumb: {
    width: 58,
    height: 72,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: c.line,
  },
  selectedThumb: { borderColor: c.green, borderWidth: 2 },
  collectionTitle: {
    fontSize: 22,
    fontFamily: f.bold,
    marginTop: 30,
    marginBottom: 16,
  },
  collection: { gap: 16, paddingBottom: 8 },
  productCard: { width: 140 },
  productImage: {
    width: 140,
    height: 180,
    backgroundColor: c.white,
    borderRadius: 8,
  },
  productTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: f.medium,
    marginTop: 10,
  },
  title: {
    fontSize: 25,
    lineHeight: 34,
    fontFamily: f.bold,
    letterSpacing: -0.4,
  },
  color: { fontSize: 15, lineHeight: 24, color: c.muted, marginTop: 5 },
  description: { fontSize: 16, lineHeight: 27, marginTop: 19 },
  sizes: { marginTop: 24 },
  sizeLabel: { fontSize: 13, lineHeight: 21, color: c.muted },
  sizeValues: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  size: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 42,
    justifyContent: "center",
  },
  sizeText: { fontSize: 14, lineHeight: 22, fontFamily: f.medium },
  purchase: { marginTop: 27 },
  note: { fontSize: 13, lineHeight: 22, color: c.muted, marginTop: 12 },
  error: {
    backgroundColor: c.sand,
    padding: 14,
    borderRadius: 8,
    marginTop: 14,
  },
  errorText: { fontSize: 14, lineHeight: 23 },
  source: {
    borderTopWidth: 1,
    borderColor: c.line,
    marginTop: 26,
    paddingTop: 17,
  },
  sourceText: { fontSize: 12, lineHeight: 21, color: c.muted, marginBottom: 5 },
});
