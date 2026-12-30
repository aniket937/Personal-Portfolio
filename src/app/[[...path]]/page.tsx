import { cache } from "react";
import Portfolio from "../../components/Portfolio";
import { ContentProvider } from "../../components/ContentProvider";
import { readStore } from "../../server/store";
export const dynamic = "force-dynamic";
const load = cache(readStore);
export async function generateMetadata() {
  const { profile } = (await load()).data;
  return {
    title: profile.name + " · From Data to Intelligence",
    description: profile.role + " · " + profile.city,
  };
}
export default async function Page() {
  const { data } = await load();
  return (
    <ContentProvider value={data}>
      <Portfolio />
    </ContentProvider>
  );
}
