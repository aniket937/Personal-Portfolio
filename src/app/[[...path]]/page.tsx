import Portfolio from "../../components/Portfolio";
import { ContentProvider } from "../../components/ContentProvider";
import { readStore } from "../../server/store";
export const dynamic = "force-dynamic";
export function generateMetadata() {
  const { profile } = readStore().data;
  return {
    title: profile.name + " · From Data to Intelligence",
    description: profile.role + " · " + profile.city,
  };
}
export default function Page() {
  const { data } = readStore();
  return (
    <ContentProvider value={data}>
      <Portfolio />
    </ContentProvider>
  );
}
