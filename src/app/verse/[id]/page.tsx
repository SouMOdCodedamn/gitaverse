import { VerseView, verseMeta, verseParams } from "@/views/BookViews";

type P = { params: Promise<{ id: string }> };
export const generateStaticParams = verseParams;
export const generateMetadata = ({ params }: P) => verseMeta(params, "en");
export default function Page({ params }: P) {
  return <VerseView params={params} lang="en" />;
}
