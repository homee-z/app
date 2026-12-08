import { cookies } from "next/headers";

// Photo de profil pour la barre de navigation. Elle est facultative : en cas
// d'erreur on retombe sur l'initiale au lieu de bloquer la page.
export async function getMyAvatarUrl(): Promise<string | null> {
    const token = (await cookies()).get("access_token")?.value;
    if (!token) return null;

    try {
        const res = await fetch(`${process.env.API_URL}/users/me`, {
            headers: { Cookie: `access_token=${token}` },
            cache: "no-store",
        });
        if (!res.ok) return null;
        const json = await res.json();
        return json?.data?.avatarUrl ?? null;
    } catch {
        return null;
    }
}
