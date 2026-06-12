import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, type Booking } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const STATUS_STYLE = {
  pending:   "bg-yellow-500/10 text-yellow-400 border-yellow-500/30",
  confirmed: "bg-blue-500/10   text-blue-400   border-blue-500/30",
  done:      "bg-green-500/10  text-green-400  border-green-500/30",
  cancelled: "bg-red-500/10    text-red-400    border-red-500/30",
};

const STATUS_LABELS = {
  pending: "Pending", confirmed: "Confirmed", done: "Done", cancelled: "Cancelled",
};

export default function DashboardPage() {
  const { signOut } = useAuth();
  const navigate    = useNavigate();

  const [bookings,    setBookings]    = useState<Booking[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate,   setFilterDate]   = useState("");
  const [editNotes,    setEditNotes]    = useState<{ id: string; notes: string } | null>(null);

  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

  async function fetchBookings() {
    setLoading(true);
    const { data } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });
    setBookings(data || []);
    setLoading(false);
  }

  useEffect(() => { fetchBookings(); }, []);

  async function updateStatus(id: string, status: string) {
    await supabase.from("bookings").update({ status }).eq("id", id);
    setBookings((b) => b.map((x) => x.id === id ? { ...x, status: status as Booking["status"] } : x));
  }

  async function deleteBooking(id: string) {
    if (!confirm("Yeh booking delete karna chahte ho?")) return;
    await supabase.from("bookings").delete().eq("id", id);
    setBookings((b) => b.filter((x) => x.id !== id));
  }

  async function saveNotes(id: string, notes: string) {
    await supabase.from("bookings").update({ admin_notes: notes }).eq("id", id);
    setBookings((b) => b.map((x) => x.id === id ? { ...x, admin_notes: notes } : x));
    setEditNotes(null);
  }

  const handleLogout = async () => { await signOut(); navigate("/admin/login"); };

  const filtered = bookings.filter((b) => {
    if (filterStatus !== "all" && b.status !== filterStatus) return false;
    if (filterDate && b.date !== filterDate) return false;
    return true;
  });

  // ── Stats ──────────────────────────────────────────────
  const todayCount   = bookings.filter((b) => b.date === today).length;
  const totalRevenue = bookings
    .filter((b) => b.status === "done")
    .reduce((s, b) => s + Number(b.grand_total), 0);
  const totalCustomers = new Set(bookings.map((b) => b.phone)).size;

  const serviceCounts: Record<string, number> = {};
  bookings.flatMap((b) => b.lines || []).forEach((l) => {
    serviceCounts[l.name] = (serviceCounts[l.name] || 0) + l.qty;
  });
  const popularService =
    Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  const stats = [
    { label: "Aaj Ki Bookings",  value: todayCount,                                  sub: "today" },
    { label: "Total Revenue",     value: `Rs.${totalRevenue.toLocaleString("en-PK")}`, sub: "completed only" },
    { label: "Total Customers",   value: totalCustomers,                               sub: "unique numbers" },
    { label: "Popular Service",   value: popularService,                               sub: "most booked" },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* ── Header ── */}
      <div className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between sticky top-0 bg-zinc-950 z-10">
        <h1 className="text-xl font-bold tracking-tight">💈 FadeCraft Admin</h1>
        <div className="flex items-center gap-4">
          <button onClick={fetchBookings} className="text-zinc-400 hover:text-white text-sm transition">
            Refresh
          </button>
          <button onClick={handleLogout} className="text-zinc-500 hover:text-white text-sm transition">
            Logout
          </button>
        </div>
      </div>

      <div className="p-6 max-w-6xl mx-auto">
        {/* ── Stats ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
              <p className="text-zinc-500 text-xs uppercase tracking-widest mb-2">{s.label}</p>
              <p className="text-2xl font-bold text-white truncate">{s.value}</p>
              <p className="text-zinc-600 text-xs mt-1">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* ── Filters ── */}
        <div className="flex gap-3 mb-5 flex-wrap items-center">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="done">Done</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
          />

          {filterDate && (
            <button onClick={() => setFilterDate("")} className="text-zinc-500 hover:text-white text-sm transition">
              Clear
            </button>
          )}

          <span className="ml-auto text-zinc-500 text-sm">
            {filtered.length} booking{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* ── Bookings ── */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 text-zinc-600">Koi booking nahi mili</div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div key={b.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 hover:border-zinc-700 transition">
                <div className="flex items-start justify-between gap-4 flex-wrap">

                  {/* Left */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="font-semibold text-white text-lg">{b.name}</span>
                      <span className="text-zinc-600 text-xs font-mono">{b.ref}</span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[b.status]}`}>
                        {STATUS_LABELS[b.status]}
                      </span>
                    </div>

                    <div className="flex gap-4 text-sm text-zinc-400 mb-3 flex-wrap">
                      <span>📱 {b.phone}</span>
                      <span>📅 {b.date} @ {b.time}</span>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-2">
                      {(b.lines || []).map((l, i) => (
                        <span key={i} className="text-xs bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-lg">
                          {l.name} ×{l.qty}
                        </span>
                      ))}
                    </div>

                    {b.notes && (
                      <p className="text-xs text-zinc-500 mt-1">
                        💬 Customer: {b.notes}
                      </p>
                    )}
                    {b.admin_notes && (
                      <p className="text-xs text-blue-400 mt-1">
                        📝 Admin: {b.admin_notes}
                      </p>
                    )}
                  </div>

                  {/* Right */}
                  <div className="flex flex-col items-end gap-3">
                    <span className="font-bold text-xl text-white">
                      Rs.{Number(b.grand_total).toLocaleString("en-PK")}
                    </span>

                    <div className="flex gap-2 flex-wrap justify-end">
                      <select
                        value={b.status}
                        onChange={(e) => updateStatus(b.id, e.target.value)}
                        className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="done">Done</option>
                        <option value="cancelled">Cancelled</option>
                      </select>

                      <button
                        onClick={() => setEditNotes({ id: b.id, notes: b.admin_notes || "" })}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs px-3 py-1.5 rounded-lg transition"
                      >
                        📝 Notes
                      </button>

                      <button
                        onClick={() => deleteBooking(b.id)}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs px-3 py-1.5 rounded-lg transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Notes Modal ── */}
      {editNotes && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-full max-w-md">
            <h3 className="font-semibold text-white mb-4">Admin Notes</h3>
            <textarea
              value={editNotes.notes}
              onChange={(e) => setEditNotes({ ...editNotes, notes: e.target.value })}
              rows={4}
              placeholder="Koi note likhna chahte ho..."
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 text-white text-sm resize-none focus:outline-none focus:border-zinc-500 transition"
            />
            <div className="flex gap-3 mt-4 justify-end">
              <button
                onClick={() => setEditNotes(null)}
                className="text-zinc-500 hover:text-white text-sm px-4 py-2 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => saveNotes(editNotes.id, editNotes.notes)}
                className="bg-white text-black text-sm font-semibold px-5 py-2 rounded-xl hover:bg-zinc-200 transition"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
