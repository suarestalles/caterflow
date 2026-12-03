
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  Loader2,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Users,
  XCircle
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { apiRequest, ApiError } from "@/lib/api/client";

type EventStatus =
  | "draft"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

type Event = {
  id: string;
  tenant_id: string;
  client_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  guest_count: number;
  status: EventStatus;
  address_line: string | null;
  address_line_2: string | null;
  postal_code: string | null;
  city: string | null;
  province: string | null;
  country: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type EventListResponse = {
  items: Event[];
  total: number;
  offset: number;
  limit: number;
};

type ClientSummary = {
  id: string;
  name: string;
};

type ClientListResponse = {
  items: ClientSummary[];
  total: number;
  offset: number;
  limit: number;
};

const PAGE_SIZE = 10;

const STATUS_OPTIONS: EventStatus[] = [
  "draft",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
];

const STATUS_STYLES: Record<EventStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  confirmed: "bg-blue-500/10 text-blue-700",
  in_progress: "bg-amber-500/10 text-amber-700",
  completed: "bg-green-500/10 text-green-700",
  cancelled: "bg-destructive/10 text-destructive",
};

export default function EventsPage() {
  const t = useTranslations("Events");
  const locale = useLocale();

  const [events, setEvents] = useState<Event[]>([]);
  const [clients, setClients] = useState<Record<string, string>>({});
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [status, setStatus] = useState<EventStatus | "all">("all");
  const [startsAtFrom, setStartsAtFrom] = useState("");
  const [startsAtTo, setStartsAtTo] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (startsAtFrom && startsAtTo && startsAtFrom > startsAtTo) {
      throw new Error(t("invalidDateRange"));
    }

    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(PAGE_SIZE),
    });

    if (search) params.set("search", search);
    if (status !== "all") params.set("status", status);

    if (startsAtFrom) {
      params.set(
        "starts_at_from",
        new Date(`${startsAtFrom}T00:00:00`).toISOString(),
      );
    }

    if (startsAtTo) {
      params.set(
        "starts_at_to",
        new Date(`${startsAtTo}T23:59:59.999`).toISOString(),
      );
    }

    const [eventsResponse, clientsResponse] = await Promise.all([
      apiRequest<EventListResponse>(`events/?${params.toString()}`),
      apiRequest<ClientListResponse>(
        "clients/?offset=0&limit=100&status=all",
      ).catch(() => null),
    ]);

    const clientMap: Record<string, string> = {};

    for (const client of clientsResponse?.items ?? []) {
      clientMap[client.id] = client.name;
    }

    return {
      events: eventsResponse.items,
      total: eventsResponse.total,
      clients: clientMap,
    };
  }, [offset, search, status, startsAtFrom, startsAtTo, t]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialEvents() {
      try {
        setError("");
        const data = await fetchEvents();

        if (!cancelled) {
          setEvents(data.events);
          setTotal(data.total);
          setClients(data.clients);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : t("loadError"),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialEvents();

    return () => {
      cancelled = true;
    };
  }, [fetchEvents, reloadKey, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setOffset(0);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  function handleFilterChange(
    callback: () => void,
  ) {
    setOffset(0);
    callback();
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Europe/Madrid",
    }).format(new Date(value));
  }

  function getLocation(event: Event) {
    return [event.city, event.province]
      .filter(Boolean)
      .join(", ");
  }

  type EventAction = "confirm" | "start" | "complete" | "cancel";

  async function handleEventAction(
    event: Event,
    action: EventAction,
    ) {
    const confirmationMessages: Record<EventAction, string> = {
        confirm: t("confirmActions.confirm"),
        start: t("confirmActions.start"),
        complete: t("confirmActions.complete"),
        cancel: t("confirmActions.cancel"),
    };
    if (!window.confirm(confirmationMessages[action])) {
        return;
    }
    setActionLoadingId(event.id);
    setError("");
    try {
        if (action === "confirm") {
        await apiRequest<Event>(`events/${event.id}`, {
            method: "PATCH",
            body: JSON.stringify({
            status: "confirmed",
            }),
        });
        }
        if (action === "start") {
        await apiRequest<Event>(`events/${event.id}`, {
            method: "PATCH",
            body: JSON.stringify({
            status: "in_progress",
            }),
        });
        }
        if (action === "complete") {
        await apiRequest<Event>(
            `events/${event.id}/complete`,
            {
            method: "POST",
            },
        );
        }
        if (action === "cancel") {
        await apiRequest<Event>(
            `events/${event.id}/cancel`,
            {
            method: "POST",
            },
        );
        }
        setReloadKey((current) => current + 1);
    } catch (err) {
        setError(
        err instanceof ApiError
            ? err.message
            : t("actionError"),
        );
    } finally {
        setActionLoadingId(null);
    }
  }

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          CaterFlow / {t("section")}
        </p>

        <h2 className="mt-2 text-2xl font-bold tracking-tight">
          {t("title")}
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold">
              {t("registered")}
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              {t("total", { count: total })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setReloadKey((current) => current + 1);
            }}
            disabled={isLoading}
            title={t("refresh")}
            aria-label={t("refresh")}
            className="flex size-10 items-center justify-center rounded-md border transition hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              className={`size-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </button>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <select
            value={status}
            onChange={(event) =>
              handleFilterChange(() =>
                setStatus(event.target.value as EventStatus | "all"),
              )
            }
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">{t("allStatuses")}</option>

            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {t(`status.${option}`)}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              aria-label={t("startsAtFrom")}
              title={t("startsAtFrom")}
              value={startsAtFrom}
              onChange={(event) =>
                handleFilterChange(() =>
                  setStartsAtFrom(event.target.value),
                )
              }
              className="h-10 min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-primary"
            />

            <input
              type="date"
              aria-label={t("startsAtTo")}
              title={t("startsAtTo")}
              value={startsAtTo}
              onChange={(event) =>
                handleFilterChange(() =>
                  setStartsAtTo(event.target.value),
                )
              }
              className="h-10 min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-md bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-3 py-3 font-medium">
                  {t("name")}
                </th>

                <th className="px-3 py-3 font-medium">
                  {t("client")}
                </th>

                <th className="px-3 py-3 font-medium">
                  {t("date")}
                </th>

                <th className="px-3 py-3 font-medium">
                  {t("guests")}
                </th>

                <th className="px-3 py-3 font-medium">
                  {t("location")}
                </th>

                <th className="px-3 py-3 font-medium">
                  {t("statusLabel")}
                </th>

                <th className="px-3 py-3 text-right font-medium">
                  {t("actions.label")}
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-10 text-center text-muted-foreground"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      {t("loading")}
                    </span>
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-12 text-center"
                  >
                    <CalendarDays className="mx-auto mb-3 size-8 text-muted-foreground/50" />

                    <p className="font-medium">{t("empty")}</p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("emptyDescription")}
                    </p>
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b last:border-0"
                  >
                    <td className="px-3 py-4">
                      <p className="font-medium">{event.name}</p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("eventId", {
                          id: event.id.slice(0, 8),
                        })}
                      </p>
                    </td>

                    <td className="px-3 py-4">
                      <span className="font-medium">
                        {clients[event.client_id] ?? t("unknownClient")}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      <div className="space-y-1">
                        <p className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5 text-muted-foreground" />
                          {formatDate(event.starts_at)}
                        </p>

                        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock3 className="size-3.5" />
                          {t("endsAt", {
                            date: formatDate(event.ends_at),
                          })}
                        </p>
                      </div>
                    </td>

                    <td className="px-3 py-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-4 text-muted-foreground" />
                        {event.guest_count}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex items-start gap-1.5 text-muted-foreground">
                        <MapPin className="mt-0.5 size-4 shrink-0" />

                        <div>
                          <p>
                            {getLocation(event) || "—"}
                          </p>

                          {event.address_line && (
                            <p className="mt-1 text-xs">
                              {event.address_line}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[event.status]}`}
                      >
                        {t(`status.${event.status}`)}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                        <div className="flex items-center justify-end gap-1">
                            <Link
                                href={`/events/${event.id}`}
                                title={t("actions.details")}
                                aria-label={t("actions.details")}
                                className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted"
                                >
                                <Eye className="size-4" />
                            </Link>
                            {actionLoadingId === event.id ? (
                                <Loader2 className="size-4 animate-spin text-muted-foreground" />
                            ) : (
                            <>
                                {event.status === "draft" && (
                                <button
                                    type="button"
                                    onClick={() => handleEventAction(event, "confirm")}
                                    title={t("actions.confirm")}
                                    aria-label={t("actions.confirm")}
                                    disabled={actionLoadingId !== null}
                                    className="flex size-9 items-center justify-center rounded-md text-blue-700 transition hover:bg-blue-500/10 disabled:opacity-40"
                                >
                                    <Check className="size-4" />
                                </button>
                                )}

                                {event.status === "confirmed" && (
                                <button
                                    type="button"
                                    onClick={() => handleEventAction(event, "start")}
                                    title={t("actions.start")}
                                    aria-label={t("actions.start")}
                                    disabled={actionLoadingId !== null}
                                    className="flex size-9 items-center justify-center rounded-md text-amber-700 transition hover:bg-amber-500/10 disabled:opacity-40"
                                >
                                    <Play className="size-4" />
                                </button>
                                )}

                                {event.status === "in_progress" && (
                                <button
                                    type="button"
                                    onClick={() => handleEventAction(event, "complete")}
                                    title={t("actions.complete")}
                                    aria-label={t("actions.complete")}
                                    disabled={actionLoadingId !== null}
                                    className="flex size-9 items-center justify-center rounded-md text-green-700 transition hover:bg-green-500/10 disabled:opacity-40"
                                >
                                    <CheckCircle2 className="size-4" />
                                </button>
                                )}

                                {!["completed", "cancelled"].includes(event.status) && (
                                <button
                                    type="button"
                                    onClick={() => handleEventAction(event, "cancel")}
                                    title={t("actions.cancel")}
                                    aria-label={t("actions.cancel")}
                                    disabled={actionLoadingId !== null}
                                    className="flex size-9 items-center justify-center rounded-md text-destructive transition hover:bg-destructive/10 disabled:opacity-40"
                                >
                                    <XCircle className="size-4" />
                                </button>
                                )}

                                {["completed", "cancelled"].includes(event.status) && (
                                <span className="px-2 text-xs text-muted-foreground">
                                    —
                                </span>
                                )}
                            </>
                            )}
                        </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {t("page", {
              current: currentPage,
              total: totalPages,
            })}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={offset === 0 || isLoading}
              onClick={() =>
                setOffset((value) =>
                  Math.max(0, value - PAGE_SIZE),
                )
              }
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("previous")}
            </button>

            <button
              type="button"
              disabled={offset + PAGE_SIZE >= total || isLoading}
              onClick={() =>
                setOffset((value) => value + PAGE_SIZE)
              }
              className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
            >
              {t("next")}
            </button>
          </div>
        </footer>
      </section>
    </AppShell>
  );
}
