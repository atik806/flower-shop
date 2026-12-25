import ProductShell from "./product-shell";

/** A deleted or mistyped product: a real 404 for search engines, with other flowers to look at. */
export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-20 pt-6 lg:px-8">
      <ProductShell slug="" />
    </div>
  );
}
