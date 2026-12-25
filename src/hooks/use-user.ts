import { lovable } from "@/integrations/lovable-client";

/** The signed-in user's id. Only call inside the signed-in layout, which renders after a session exists. */
export function useUserId(): string {
  const { data: session } = lovable.auth.useSession();
  const id = session?.user.id;
  if (!id) throw new Error("No signed-in user");
  return id;
}
