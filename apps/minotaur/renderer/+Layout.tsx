import { type PropsWithChildren } from "react";
import { AlertArea } from "@/shared/components/app/layout/components/alert-area";

export default function Layout({ children }: PropsWithChildren) {
  return (
    <div className="responsive mx-auto min-h-dvh py-8">
      <AlertArea />
      {children}
    </div>
  )
}