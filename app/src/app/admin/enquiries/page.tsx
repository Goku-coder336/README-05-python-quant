import { listEnquiries } from "@/lib/enquiries";
import { enquiryStatusAction } from "../actions";
export const metadata = { title: "Call enquiries" };
export const dynamic = "force-dynamic";
export default async function AdminEnquiries() {
  const list = await listEnquiries();
  return (
    <div>
      <h1 className="font-display text-4xl">Call enquiries</h1>
      <p className="mt-2 max-w-2xl text-muted">Questions left by callers to the phone assistant, newest first. Urgent ones are highlighted. Call the person back, then mark it.</p>
      {list.length === 0 ? <div className="card mt-6 p-10 text-center text-muted">No enquiries yet.</div> :
        <ul className="mt-6 grid gap-3">{list.map(e => (
          <li key={e.id} className={`card p-5 ${e.urgent && e.status === "new" ? "border-2 border-danger" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{e.urgent && <span className="mr-2 rounded-full bg-danger px-2 py-0.5 text-xs text-white">Urgent</span>}{e.callerName ?? "Unknown caller"} · <a className="underline" href={`tel:${e.callerPhone ?? ""}`}>{e.callerPhone}</a></p>
              <p className="text-sm text-muted">{e.id.slice(0, 8)} · {new Date(e.createdAt).toLocaleString("en-GB")} · {e.status.replace("_", " ")}</p>
            </div>
            <p className="mt-2">{e.question}</p>
            <p className="mt-2 text-sm text-muted">{[e.eventType, e.eventDate, e.city, e.language].filter(Boolean).join(" · ") || "No event details given"}</p>
            {e.status === "new" && <form action={enquiryStatusAction} className="mt-3 flex gap-2"><input type="hidden" name="id" value={e.id} />
              <button name="status" value="called_back" className="btn-line">Mark called back</button><button name="status" value="closed" className="btn-line">Close</button></form>}
            {e.status === "called_back" && <form action={enquiryStatusAction} className="mt-3"><input type="hidden" name="id" value={e.id} /><button name="status" value="closed" className="btn-line">Close</button></form>}
          </li>))}</ul>}
    </div>
  );
}
