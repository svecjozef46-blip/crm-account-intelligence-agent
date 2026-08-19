import { getSupabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const supabase = getSupabaseAdmin();
    const [{ data: account, error: accErr }, { data: contacts, error: conErr }, { data: deals, error: dealErr }, { data: notes, error: noteErr }, { data: insights, error: insErr }] =
      await Promise.all([
        supabase.from("accounts").select("*").eq("account_id", params.id).maybeSingle(),
        supabase.from("contacts").select("*").eq("account_id", params.id),
        supabase.from("deals").select("*").eq("account_id", params.id).order("expected_close_date", { ascending: true }),
        supabase.from("notes").select("*").eq("account_id", params.id).order("note_date", { ascending: false }),
        supabase
          .from("ai_insights")
          .select("*")
          .eq("related_table", "accounts")
          .eq("related_id", params.id)
          .order("created_at", { ascending: false }),
      ]);

    if (accErr) throw new Error(accErr.message);
    if (conErr) throw new Error(conErr.message);
    if (dealErr) throw new Error(dealErr.message);
    if (noteErr) throw new Error(noteErr.message);
    if (insErr) throw new Error(insErr.message);

    if (!account) {
      return Response.json({ error: `Účet ${params.id} nebol nájdený.` }, { status: 404 });
    }

    return Response.json({ account, contacts, deals, notes, insights });
  } catch (err: any) {
    return Response.json({ error: err?.message ?? String(err) }, { status: 500 });
  }
}
