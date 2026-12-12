import { ChapterView, chapterMeta, chapterParams } from "@/views/BookViews";

type P = { params: Promise<{ n: string }> };
export const generateStaticParams = chapterParams;
export const generateMetadata = ({ params }: P) => chapterMeta(params, "en");
export default function Page({ params }: P) {
  return <ChapterView params={params} lang="en" />;
}
