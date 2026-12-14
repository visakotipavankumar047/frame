import { FrameShell } from "@/components/frame/shell";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <FrameShell>{children}</FrameShell>;
}
