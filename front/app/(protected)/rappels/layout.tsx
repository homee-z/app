import { MembersOnly } from "@/components/guards/MembersOnly";

export default function Layout({ children }: { children: React.ReactNode }) {
    return <MembersOnly>{children}</MembersOnly>;
}
