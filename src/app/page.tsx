import { AppHeader } from "@/components/app-header";
import { BootFallback } from "@/components/boot-fallback";
import { DocumentSync } from "@/components/document-sync";
import { Explorer } from "@/components/explorer";
import { PersistedStoresBoundary } from "@/stores/persisted-stores-boundary";

// Sınır, sayfa segmentinin içinde durur: kökte durursa sunucuda askıya alınıp sayfa segmentinin
// çizilmesini engeller ve Next'in anlık gezinme doğrulaması bu yüzden hata verir.
export default function Home() {
  return (
    <PersistedStoresBoundary fallback={<BootFallback />}>
      <DocumentSync />
      <AppHeader />
      <Explorer />
    </PersistedStoresBoundary>
  );
}
