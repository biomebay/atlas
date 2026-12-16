import { AuthBrand } from "@/shared/components/app/auth/components/auth-brand";
import { QrConfirmCard } from "@/shared/components/app/auth/components/qr-confirm";

export default function Page() {
  return (
    <div className="grid w-full gap-4 pt-4 lg:grid-cols-[1fr_32rem] lg:items-start lg:gap-6 lg:pt-16">
      <AuthBrand />
      <div className="w-full">
        <QrConfirmCard />
      </div>
    </div>
  );
}
