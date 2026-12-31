import Image from "next/image";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/add-to-cart";
import { formatPrice } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  const res = await fetch(`https://api.example.com/products/${slug}`, { next: { revalidate: 60 } });
  if (!res.ok) return null;
  return res.json();
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  return (
    <article className="grid gap-10 md:grid-cols-2">
      <div className="grid gap-3">
        <Image src={product.images[0].url} width={800} height={800} className="rounded-2xl" />
        <div className="grid grid-cols-4 gap-3">
          {product.images.slice(1).map((image: { url: string; alt: string }) => (
            <img key={image.url} src={image.url} alt={image.alt} className="rounded-lg" />
          ))}
        </div>
      </div>
      <div>
        <h1 className="text-3xl font-semibold">{product.name}</h1>
        <p className="mt-2 text-xl">{formatPrice(product.price)}</p>
        {product.stock > 0 && product.stock < 5 ? <p className="text-amber-700">Only {product.stock} left</p> : null}
        <AddToCart productId={product.id} />
        <h4 className="mt-8 font-medium">Shipping</h4>
        <p>Free returns within 30 days.</p>
        <video src={product.videoUrl} autoPlay loop playsInline className="mt-6 rounded-xl" />
      </div>
    </article>
  );
}
