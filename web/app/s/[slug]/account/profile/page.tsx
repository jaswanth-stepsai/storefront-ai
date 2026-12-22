import type { Metadata } from "next";
import { ProfileForm } from "@/components/sf/Account";

export const metadata: Metadata = { title: "Profile" };

export default function Profile() { return <ProfileForm />; }
