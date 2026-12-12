import { FrontView, frontMeta, frontParams } from "@/views/BookViews";

type P = { params: Promise<{ id: string }> };
export const generateStaticParams = frontParams;
export const generateMetadata = ({ params }: P) => frontMeta(params, "en");
export default function Page({ params }: P) {
  return <FrontView params={params} lang="en" />;
}
