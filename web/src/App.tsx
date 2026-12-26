import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Sparkles,
  Mic,
  Square,
  ArrowUp,
  ArrowUpRight,
  MapPin,
  ShoppingBag,
  Leaf,
  Flame,
  Wallet,
  Clock3,
  Trash2,
  Plus,
  Minus,
  ChevronDown,
  ReceiptText,
  LogOut,
  X,
  Star,
  Check,
  UserRound,
  ShieldCheck,
  Utensils,
  ChevronRight,
  LoaderCircle,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";
import "./app.css";
const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const labels: Record<string, string> = {
  veg: "Vegetarian",
  nonveg: "Non-vegetarian",
  jain: "Jain",
  eggetarian: "Eggetarian",
};
const errors: Record<string, string> = {
  VOICE_NOT_CONFIGURED: "Voice is not configured on this server.",
  VOICE_KEY_INVALID: "The voice service rejected its key.",
  VOICE_RATE_LIMITED: "Voice is busy. Try again later.",
  VOICE_BAD_REQUEST: "Try a shorter recording in a supported browser.",
  VOICE_UNREACHABLE: "Cannot reach the voice service.",
  BAD_CREDENTIALS: "Check your email and password.",
  OVER_BUDGET:
    "This exceeds your budget. Adjust your cart or approve a new limit.",
  INVALID_CONFIRMATION:
    "This preview expired or changed. Review your cart again.",
  INVALID_INPUT: "Check the information you entered.",
  CART_CHANGED_RETRY: "Your cart changed. Check it and try again.",
  CANNOT_CANCEL: "Preparation has started. This order cannot be cancelled.",
  UNAUTHORIZED: "Sign in again to continue.",
  INTERNAL: "The server could not complete this action.",
};
function friendly(e: any) {
  const msg = String(e?.message ?? e);
  return (
    errors[msg] ??
    (msg.includes("Failed to fetch")
      ? "Cannot reach Twiggy. Check your connection."
      : msg.replaceAll("_", " "))
  );
}
function req(
  path: string,
  method = "GET",
  data?: unknown,
  signal?: AbortSignal,
) {
  const audio = data instanceof Blob;
  return fetch(BASE + path, {
    method,
    signal,
    headers: {
      "content-type": audio ? data.type.split(";")[0] : "application/json",
      authorization: "Bearer " + (sessionStorage.token ?? ""),
    },
    body: audio ? data : data === undefined ? undefined : JSON.stringify(data),
  });
}
async function api(path: string, method?: string, data?: unknown) {
  const r = await req(path, method, data);
  const d = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Error(
      d.error ??
        (r.status === 429
          ? "Too many requests. Please wait a minute."
          : "Request failed. Try again."),
    );
  return d;
}
async function sse(r: Response, on: (e: string, d: any) => void) {
  if (!r.ok) throw new Error("Request failed");
  const rd = r.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await rd.read();
    if (done) return;
    buf += value;
    const parts = buf.split("\n\n");
    buf = parts.pop()!;
    for (const p of parts) {
      const [e, d] = p.split("\n");
      on(e.slice(7), JSON.parse(d.slice(6)));
    }
  }
}
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
function Logo() {
  return (
    <div className="logo">
      <span>
        <Sparkles size={23} />
      </span>
      Twiggy <em>Genie</em>
    </div>
  );
}
function Bowl() {
  return (
    <svg className="bowl" aria-hidden="true" viewBox="0 0 340 235" fill="none">
      <ellipse cx="164" cy="211" rx="107" ry="9" fill="#ed9b59" opacity=".32" />
      <g
        stroke="#512c22"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          fill="#ffbd33"
          d="M44 65q3 17 16 18-14 3-16 18-3-15-16-18 13-2 16-18zM280 132q3 13 13 15-11 3-13 14-2-12-13-14 11-2 13-15z"
        />
        <path
          d="M73 45l-9-11m23 6-2-16m-24 36-14-6m216 132 14 7m-18 3 5 9"
          stroke="#ff6730"
          strokeWidth="5"
        />
        <path
          fill="#86bc54"
          d="M119 118Q46 114 63 80q-4-25 20-17 14-31 28 3 23 6 8 52Z"
        />
        <path d="m83 80 32 34m-16-19-1-15" />
        <path
          fill="#367b51"
          d="M108 101 93 57l26-11 19 51m-8-2-3-54 29 1 1 54"
        />
        <path
          d="M161 71 300 12q7 0 5 8L163 77m4 0 143-37q8 3 3 9L168 83"
          fill="#b86735"
        />
        <path
          d="M155 101V68q0-14 14-14t14 14v35m-17 0V68q0-12 10-12t10 11v34m-9-1V65q0-13 11-13t11 13v37"
          stroke="#ffad1c"
          strokeWidth="8"
        />
        <ellipse cx="161" cy="110" rx="99" ry="22" fill="#da4d20" />
        <path d="M90 110q15-40 39-20 9-26 32-7 32-19 49 25" fill="#ffb42a" />
        <path
          d="M99 108q9-21 24-12t30 0 36 5m-57-13q16 5 27-2"
          stroke="#ffe88c"
          strokeWidth="6"
        />
        <ellipse
          cx="215"
          cy="88"
          rx="33"
          ry="40"
          transform="rotate(38 215 88)"
          fill="#fffdf0"
        />
        <circle cx="213" cy="91" r="18" fill="#ff9d16" />
        <path d="M202 89q1-6 8-8" stroke="white" strokeWidth="4" />
        <path d="M79 101q9-30 33-8l6 19" fill="#eb4822" />
        <path d="m82 81 6 8 7-9m-8 10-14-2" stroke="#387846" strokeWidth="6" />
        <path d="M122 192v13q38 13 78 0v-13" fill="#f47a35" />
        <path d="M65 112Q80 204 162 201q80 2 96-89" fill="#fffef4" />
        <path
          d="M73 128q13 54 69 70-34-18-45-67"
          fill="#ffddb0"
          stroke="none"
        />
        <path
          d="M63 103q93 18 195 0 10 5 1 14-95 20-196 0-9-7 0-14Z"
          fill="#ff6529"
        />
        <path d="M157 155q8 14 17 0" strokeWidth="4" />
        <g fill="#512c22">
          <ellipse cx="134" cy="150" rx="3" ry="5" />
          <ellipse cx="197" cy="150" rx="3" ry="5" />
        </g>
        <path stroke="#ffae8d" strokeWidth="8" d="M115 160h10m79 0h10" />
        <path
          d="m141 103 7-3m10 7 4-6m16 4 7 1"
          strokeWidth="6"
          stroke="#468852"
        />
        <path
          d="M36 152q17-1 19 19-18 2-19-19zm233-68q4-17 20-13-1 15-20 13z"
          fill="#89bf56"
        />
      </g>
    </svg>
  );
}
function Profile({
  mode,
  done,
  me,
}: {
  mode: "login" | "signup" | "edit";
  done: () => void;
  me?: any;
}) {
  const [err, error] = useState(""),
    [saving, save] = useState(false);
  return (
    <form
      className="profile"
      onSubmit={async (e) => {
        e.preventDefault();
        const f: any = Object.fromEntries(new FormData(e.currentTarget));
        if (mode !== "login") {
          f.budget = Number(f.budget);
          f.allergens = f.allergens
            .split(",")
            .map((x: string) => x.trim().toLowerCase())
            .filter(Boolean);
        }
        save(true);
        try {
          const d = await api(
            mode === "edit" ? "/api/me" : "/api/" + mode,
            mode === "edit" ? "PATCH" : "POST",
            f,
          );
          if (d.token) sessionStorage.token = d.token;
          done();
        } catch (e) {
          error(friendly(e));
        } finally {
          save(false);
        }
      }}
    >
      {mode !== "edit" && (
        <>
          <label>
            Email
            <input
              type="email"
              required
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              name="password"
              minLength={8}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder="8 or more characters"
            />
          </label>
        </>
      )}
      {mode !== "login" && (
        <>
          <div className="pair">
            <label>
              Diet
              <select name="diet" defaultValue={me?.diet}>
                {Object.entries(labels).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              City
              <select name="city" defaultValue={me?.city}>
                {[
                  "Bengaluru",
                  "Mumbai",
                  "Delhi",
                  "Hyderabad",
                  "Chennai",
                  "Pune",
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Allergens
            <input
              name="allergens"
              defaultValue={me?.allergens?.join(", ")}
              placeholder="e.g. peanut, gluten"
            />
          </label>
          <label>
            Default budget (₹)
            <input
              name="budget"
              type="number"
              min={1}
              required
              defaultValue={me?.budget ?? 500}
            />
          </label>
          <label>
            Address
            <input name="address" defaultValue={me?.address} />
          </label>
        </>
      )}
      {err && <p role="alert">{err}</p>}
      <button className="primary" disabled={saving}>
        {saving
          ? "Saving…"
          : mode === "login"
            ? "Log in"
            : mode === "edit"
              ? "Save profile"
              : "Create account"}
        <ChevronRight />
      </button>
    </form>
  );
}
const steps = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];
const statusName = (s: string) => s.toLowerCase().replaceAll("_", " ");
function logout() {
  sessionStorage.removeItem("token");
  location.reload();
}
function Main() {
  const [me, profile] = useState<any>(),
    [cart, setCart] = useState<any>({ items: [], total: 0 }),
    [orders, setOrders] = useState<any[]>([]),
    [log, chat] = useState<any[]>([]),
    [dishes, results] = useState<any[]>([]),
    [preview, review] = useState<any>(),
    [busy, working] = useState(""),
    [err, error] = useState(""),
    [watch, track] = useState(""),
    [live, status] = useState(""),
    [draft, type] = useState(""),
    [rec, record] = useState<MediaRecorder>(),
    [approved, approve] = useState<number>(),
    [audio, sound] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    feed = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    player = useRef<HTMLAudioElement | null>(null);
  async function load() {
    try {
      const user = await api("/api/me");
      profile(user);
      const [c, o] = await Promise.all([api("/api/cart"), api("/api/orders")]);
      setCart(c);
      setOrders(o.orders);
    } catch (e) {
      error(friendly(e));
    }
  }
  useEffect(() => {
    load();
    return () => player.current?.pause();
  }, []);
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log, preview]);
  useEffect(() => {
    if (!watch) return;
    const a = new AbortController();
    req("/api/orders/" + watch + "/events", "GET", undefined, a.signal)
      .then((r) =>
        sse(r, (_, d) => {
          if (a.signal.aborted) return;
          
          status(d.status);

          const trackingMessages: Record<string, string> = {
            ACCEPTED: "The restaurant has accepted your order.",
            PREPARING: "Your food is being prepared.",
            OUT_FOR_DELIVERY: "Your order is out for delivery.",
            DELIVERED: "Your order has been delivered. Enjoy your meal!",
            CANCELLED: "Your order has been cancelled."
          };

          const trackingText = trackingMessages[d.status];

          if (trackingText) {
            const eventKey = watch + ":" + d.status;

            chat((l) =>
              l.some((x) => x.eventKey === eventKey)
                ? l
                : [
                    ...l,
                    {
                      who: "genie",
                      text: trackingText,
                      eventKey
                    }
                  ]
            );
          }

          setOrders((prev) =>
            prev.map((o) =>
              o.order_id === watch ? { ...o, status: d.status } : o,
            ),
          );
        }),
      )
      .catch(() => {
        if (!a.signal.aborted) {
          error("Tracking disconnected. Tap Track to reconnect.");
          track("");
        }
      });
    return () => a.abort();
  }, [watch]);
  async function act(f: () => Promise<void>, label = "Updating") {
    working(label);
    error("");
    try {
      await f();
    } catch (e) {
      error(friendly(e));
    } finally {
      await load();
      working("");
    }
  }
  function speak(src: string) {
    player.current?.pause();
    player.current = new Audio(src);
    player.current
      .play()
      .catch(() => error("Audio could not play. Try Replay."));
  }
  function placed(d: any) {
    track(d.order_id);
    status(d.status);
    approve(undefined);
    review(undefined);
    results([]);
  }
  async function send(message: string, voice = false) {
    if (!message.trim()) return;
    if (preview && /^(yes|confirm)[.! ]*$/i.test(message.trim())) {
      type("");
      chat((l) => [...l, { who: "you", text: message }]);
      return confirm(voice);
    }
    type("");
    review(undefined);
    results([]);
    sound("");
    player.current?.pause();
    let reply = "",
      failed = false;
    chat((l) => [...l, { who: "you", text: message }]);
    await act(async () => {
      await sse(await req("/api/chat", "POST", { message }), (e, d) => {
        if (e === "text") {
          reply += d;
          chat((l) =>
            l.at(-1)?.who === "genie" && !l.at(-1)?.eventKey
              ? [...l.slice(0, -1), { who: "genie", text: l.at(-1).text + d }]
              : [...l, { who: "genie", text: d }],
          );
        }
        if (e === "tool_call")
          chat((l) => [
            ...l,
            {
              who: "tool",
              text:
                d.name +
                " " +
                JSON.stringify(d.args, (key, v) =>
                  key === "confirmation_id" ? "[hidden]" : v,
                ),
            },
          ]);
        if (e === "tool_result") {
          const r = d.result;
          if (r?.dishes) results(r.dishes);
          if (r?.error) error(friendly(r.error));
          if (r?.status === "NEEDS_SECOND_CONFIRMATION")
            review({ ...r, items: cart.items });
          if (d.name === "place_order" && r?.status === "PLACED") placed(r);
        }
        if (e === "preview") review(d);
        if (e === "failed") {
          failed = true;
          error(
            "Genie couldn’t finish this request. Check your cart before retrying. You can still review it manually.",
          );
        }
      });
      if (!reply && !failed && !voice)
        chat((l) => [
          ...l,
          {
            who: "genie",
            text: "Check the cart and results below before continuing.",
          },
        ]);
      if (voice && reply && !failed)
        try {
          const a = await api("/api/voice/tts", "POST", {
            text: reply.slice(0, 500),
          });
          if (!a.audio) throw Error();
          const src = "data:audio/wav;base64," + a.audio;
          sound(src);
          speak(src);
        } catch {
          error("Voice playback is unavailable. Your reply is shown above.");
        }
    }, "Genie is thinking");
  }
  async function mic() {
    if (rec) {
      if (rec.state === "recording") rec.stop();
      return;
    }
    working("Starting microphone");
    error("");
    player.current?.pause();
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream),
        parts: Blob[] = [];
      mr.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      mr.onstop = async () => {
        stream?.getTracks().forEach((t) => t.stop());
        record(undefined);
        working("Transcribing");
        try {
          const d = await api(
            "/api/voice/stt",
            "POST",
            new Blob(parts, { type: mr.mimeType || "audio/webm" }),
          );
          if (!d.transcript?.trim())
            throw Error("No speech detected. Try again.");
          await send(d.transcript, true);
        } catch (e) {
          error(friendly(e));
          working("");
        }
      };
      mr.start();
      record(mr);
      setTimeout(() => {
        if (mr.state === "recording") mr.stop();
      }, 28000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      error("Allow microphone access in your browser, then try again.");
    } finally {
      working("");
    }
  }
  const locked = !!busy || !!rec;
  const change = (i: any, quantity: number) =>
    act(async () => {
      review(undefined);
      await api("/api/cart", "POST", { dish_id: i.dish_id, quantity });
    });
  const confirm = (voice = false) =>
    act(async () => {
      const r = await api("/api/orders", "POST", {
        confirmation_id: preview.confirmation_id,
      }).catch((e) => {
        review(undefined);
        throw e;
      });
      if (voice) {
        const words =
          r.status === "NEEDS_SECOND_CONFIRMATION"
            ? "This order exceeds two thousand rupees. Please confirm again."
            : "Order placed. Total " + r.total + " rupees.";
        try {
          const a = await api("/api/voice/tts", "POST", { text: words });
          const src = "data:audio/wav;base64," + a.audio;
          sound(src);
          speak(src);
        } catch {
          error("Voice playback unavailable. Check the order details.");
        }
      }
      if (r.status === "NEEDS_SECOND_CONFIRMATION") {
        review({ ...r, items: cart.items });
        return;
      }
      placed(r);
      chat((l) => [
        ...l,
        {
          who: "genie",
          text:
            "Order placed for " +
            money(r.total) +
            ". Live delivery updates will appear here.",
        },
      ]);
    }, "Confirming");
  const count = cart.items.reduce((n: number, i: any) => n + i.quantity, 0);
  const budget = approved ?? me?.budget ?? 500;
  const name = me?.email?.split("@")[0].split(/[._+\d-]/)[0] || "";
  const greet =
    name && name !== "demo"
      ? name[0].toUpperCase() + name.slice(1, 14)
      : "there";
  const prompts = [
    [Flame, "Something spicy", "Order something spicy under ₹" + budget],
    [Leaf, "Light lunch", "Get me a light lunch within my budget"],
    [Wallet, "Under ₹200", "Find me a meal under ₹200"],
    [Clock3, "In 30 minutes", "Find a meal that arrives in 30 minutes"],
  ] as const;
  const trace = log.filter((x) => x.who === "tool");
  const alert = err && (
    <div role="alert">
      {err}
      <button aria-label="Dismiss" onClick={() => error("")}>
        <X />
      </button>
    </div>
  );
  if (!me)
    return (
      <div className="auth">
        <Logo />
        {alert || "Loading your profile…"}
        {err && (
          <>
            <button onClick={load}>Retry</button>
            <button onClick={logout}>Log out</button>
          </>
        )}
      </div>
    );
  return (
    <>
      <header>
        <nav>
          <Logo />
          <button
            className="location"
            disabled={locked}
            onClick={() => dialog.current?.showModal()}
          >
            <MapPin />
            {me.city}
            <ChevronDown />
          </button>
          <div className="flex1" />
          <button
            className="navCart"
            onClick={() => document.getElementById("bag")?.scrollIntoView()}
          >
            <ShoppingBag />
            {count}
          </button>
          <button
            className="account"
            aria-label="My profile"
            disabled={locked}
            onClick={() => dialog.current?.showModal()}
          >
            <span className="avatar">
              {name ? name[0].toUpperCase() : <UserRound />}
            </span>
            <span>My profile</span>
            <ChevronDown />
          </button>
        </nav>
      </header>
      <main>
        <section className="panel conversation">
          <div className="top">
            <h2>
              <Sparkles />
              Genie chat
            </h2>
            <div className="flex1" />
            <button
              className="preferences"
              disabled={locked}
              aria-label="Edit food preferences"
              onClick={() => dialog.current?.showModal()}
            >
              <span className="chip">
                <Leaf />
                {labels[me.diet]}
              </span>
              {me.allergens?.length > 0 && (
                <span className="chip allergy">
                  <ShieldCheck />
                  Avoid {me.allergens.join(", ")}
                </span>
              )}
              <SlidersHorizontal />
            </button>
          </div>
          <div className="feed" ref={feed}>
            {!log.length && !preview ? (
              <>
                <div className="hero">
                  <div>
                    <strong>Hey {greet}!</strong>
                    <h1>
                      What are you
                      <br />
                      <em>craving today?</em>
                    </h1>
                    <p>
                      Tell me your mood, budget or a dish.
                      <br />
                      I’ll find a match in {me.city}.
                    </p>
                  </div>
                  <Bowl />
                </div>
                <h3>Try a quick request</h3>
                <div className="quick">
                  {prompts.map(([Icon, label, message]) => (
                    <button
                      key={label}
                      disabled={locked}
                      onClick={() => {
                        type(message);
                        input.current?.focus();
                      }}
                    >
                      <span>
                        <Icon />
                      </span>
                      {label}
                      <ArrowUpRight />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="messages" role="log">
                  {log.map((x, i) =>
                    x.who === "tool" ? null : (
                      <div key={i} className={x.who}>
                        {x.who === "genie" && (
                          <span className="mark">
                            <Sparkles />
                          </span>
                        )}
                        <p>{x.text}</p>
                      </div>
                    ),
                  )}
                </div>
                {audio && (
                  <button className="link" onClick={() => speak(audio)}>
                    <Volume2 />
                    Replay
                  </button>
                )}
                {trace.length > 0 && (
                  <details className="trace">
                    <summary>Tool calls ({trace.length})</summary>
                    {trace.map((x, i) => (
                      <code key={i}>{x.text}</code>
                    ))}
                  </details>
                )}
                {!preview && dishes.length > 0 && (
                  <>
                    <h3>Menu matches</h3>
                    <div className="menu">
                      {dishes.slice(0, 6).map((d) => {
                        const existing = cart.items.find(
                          (i: any) => i.dish_id === d.dish_id,
                        );
                        return (
                          <article key={d.dish_id}>
                            <b>{d.name}</b>
                            <p>{d.restaurant}</p>
                            <small>
                              <Star />
                              {d.rating} · {d.eta_minutes} min · {d.veg_type} ·
                              Spice {d.spice_level}
                            </small>
                            <p>
                              {d.allergens?.join(", ") || "No listed allergens"}
                            </p>
                            <div className="row">
                              <b>{money(d.price)}</b>
                              <button
                                className="outline"
                                disabled={locked || !!existing}
                                onClick={() => change(d, 1)}
                              >
                                {existing ? "In cart" : "+ Add"}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}
            {preview && (
              <article className="preview">
                <h2>
                  <ReceiptText />
                  {preview.status === "NEEDS_SECOND_CONFIRMATION"
                    ? "Confirm again · over ₹2,000"
                    : "Review your order"}
                </h2>
                {preview.items?.map((i: any) => (
                  <p className="row" key={i.dish_id}>
                    {i.quantity} × {i.name}
                    <b>{money(i.line_total)}</b>
                  </p>
                ))}
                {preview.needs_extra_confirmation && (
                  <p>Orders over ₹2,000 require a second confirmation.</p>
                )}
                <button
                  className="primary"
                  disabled={locked}
                  onClick={() => confirm()}
                >
                  {preview.status === "NEEDS_SECOND_CONFIRMATION"
                    ? "Confirm again"
                    : "Confirm order"}{" "}
                  · {money(preview.total)}
                </button>
              </article>
            )}
          </div>
          <div className="bottom">
            {alert}
            {(busy || rec) && (
              <small role="status">
                {rec ? (
                  <>
                    <i /> Listening… Tap stop to send
                  </>
                ) : (
                  <>
                    <LoaderCircle className="spin" />
                    {busy}…
                  </>
                )}
              </small>
            )}
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                if (!locked) send(draft.trim());
              }}
            >
              <input
                ref={input}
                aria-label="Message Genie"
                placeholder="Ask Genie for food…"
                maxLength={1000}
                value={draft}
                onChange={(e) => type(e.target.value)}
                disabled={locked}
              />
              <button
                type="button"
                disabled={!!busy}
                className={rec ? "recording" : ""}
                aria-label={rec ? "Stop and send" : "Speak to Genie"}
                onClick={mic}
              >
                {rec ? <Square /> : <Mic />}
              </button>
              <button
                className="primary"
                aria-label="Send"
                disabled={locked || !draft.trim()}
              >
                <ArrowUp />
              </button>
            </form>
            <div className="hint">
              <ShieldCheck />
              You review every order before it’s placed.
            </div>
          </div>
        </section>
        <aside>
          <section className="panel side" id="bag">
            <div className="row">
              <h2>
                <ShoppingBag />
                Your cart <small className="badge">{count}</small>
              </h2>
              <b>{money(cart.total)}</b>
            </div>
            {!count ? (
              <div className="empty">
                <div className="bag">
                  <ShoppingBag />
                  <Sparkles />
                </div>
                <b>Your cart is empty</b>
                <p>Ask Genie or add a dish to get started.</p>
              </div>
            ) : (
              cart.items.map((i: any) => (
                <div className="line" key={i.dish_id}>
                  <b>{i.name}</b>
                  <p>
                    {i.restaurant} · {i.eta_minutes} min
                  </p>
                  <div className="row">
                    <div className="stepper">
                      <button
                        disabled={locked}
                        aria-label={"Remove one " + i.name}
                        onClick={() => change(i, i.quantity - 1)}
                      >
                        <Minus />
                      </button>
                      {i.quantity}
                      <button
                        disabled={locked || i.quantity >= 20}
                        aria-label={"Add one " + i.name}
                        onClick={() => change(i, i.quantity + 1)}
                      >
                        <Plus />
                      </button>
                    </div>
                    <b>{money(i.line_total)}</b>
                  </div>
                </div>
              ))
            )}
            <details className="budget">
              <summary>
                <Wallet /> {approved ? "Approved" : "Default"} budget
                <b>{money(budget)}</b>
                <ChevronDown />
              </summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amount = Number(new FormData(e.currentTarget).get("b"));
                  act(async () => {
                    await api("/api/cart/budget", "POST", { amount });
                    review(undefined);
                    approve(amount);
                  });
                }}
              >
                <input
                  name="b"
                  aria-label="New budget"
                  type="number"
                  required
                  min={1}
                  placeholder="New budget"
                />
                <button className="outline" disabled={locked}>
                  Approve
                </button>
              </form>
            </details>
            {!!count && (
              <button
                disabled={locked}
                className="primary wide"
                onClick={() =>
                  act(async () => {
                    review(await api("/api/orders/preview", "POST"));
                    document.querySelector(".conversation")?.scrollIntoView();
                  })
                }
              >
                Review cart <ChevronRight />
              </button>
            )}
            <button
              className="reset"
              disabled={locked}
              onClick={() => {
                if (
                  count &&
                  !window.confirm("Remove all dishes and reset cart limits?")
                )
                  return;
                act(async () => {
                  await api("/api/cart", "DELETE");
                  approve(undefined);
                  review(undefined);
                  results([]);
                });
              }}
            >
              <Trash2 />
              Reset cart and limits
            </button>
          </section>
          <section className="panel side">
            <h2>
              <ReceiptText />
              Orders
            </h2>
            {!orders.length ? (
              <div className="noOrders">
                <Utensils />
                <div>
                  <b>No orders yet</b>
                  <p>Track your next order here.</p>
                </div>
              </div>
            ) : (
              orders.map((o) => {
                const id = o.order_id,
                  s = watch === id && live ? live : o.status;
                return (
                  <article className="order" key={id}>
                    <div className="row">
                      <b>{money(o.total)}</b>
                      <span className="status">{statusName(s)}</span>
                    </div>
                    <p>
                      {o.items
                        ?.map((i: any) => i.quantity + " × " + i.name)
                        .join(", ")}
                    </p>
                    {watch === id && s !== "CANCELLED" && (
                      <ol>
                        {steps.map((step, i) => (
                          <li
                            className={i <= steps.indexOf(s) ? "done" : ""}
                            key={step}
                          >
                            <Check />
                            {statusName(step)}
                          </li>
                        ))}
                      </ol>
                    )}
                    <div className="row">
                      <button
                        className="link"
                        onClick={() => {
                          status("");
                          track(watch === id ? "" : id);
                        }}
                      >
                        {watch === id
                          ? "Hide details"
                          : s === "CANCELLED"
                            ? "Cancelled"
                            : s === "DELIVERED"
                              ? "Details"
                              : "Track order"}
                      </button>
                      {["PLACED", "ACCEPTED"].includes(s) && (
                        <button
                          disabled={locked}
                          onClick={() => {
                            if (window.confirm("Cancel this order?"))
                              act(async () => {
                                await api(
                                  "/api/orders/" + id + "/cancel",
                                  "POST",
                                );
                                track("");
                              });
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </aside>
      </main>
      <dialog ref={dialog}>
        <div className="row">
          <h2>
            <UserRound />
            Your profile
          </h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p>{me.email}</p>
        <Profile
          key={JSON.stringify(me)}
          mode="edit"
          me={me}
          done={() => {
            dialog.current?.close();
            review(undefined);
            results([]);
            load();
          }}
        />
        <button className="reset" onClick={logout}>
          <LogOut />
          Log out
        </button>
      </dialog>
    </>
  );
}
function App() {
  const [inside, login] = useState(!!sessionStorage.token),
    [signup, toggle] = useState(false);
  return inside ? (
    <Main />
  ) : (
    <main className="auth">
      <section className="panel">
        <Logo />
        <div className="mini">
          <Bowl />
        </div>
        <h2>{signup ? "Create your account" : "Welcome back"}</h2>
        <Profile
          key={String(signup)}
          mode={signup ? "signup" : "login"}
          done={() => login(true)}
        />
        <button className="link" onClick={() => toggle(!signup)}>
          {signup ? "Already registered? Log in" : "Create an account"}
        </button>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);