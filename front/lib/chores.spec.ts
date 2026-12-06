import { applyChoreChange, CHORE_TAGS, collectTags, tagOptions, dayToIso, dueLabel, filterChores, groupByStatus, NO_FILTERS, notifyAt, reminderAt, reminderTime, toDayString } from "./chores";
import { describe, it, expect } from "@jest/globals";
import type { Chore } from "@/types/chore-types";

const chore = (overrides: Partial<Chore> = {}): Chore => ({
    id: "c1",
    householdId: "h1",
    createdById: "alice",
    assignedToId: "bob",
    name: "Sortir les poubelles",
    description: "",
    status: "todo",
    dueDate: "2026-12-10T12:00:00.000Z",
    tags: ["Extérieur"],
    reminder: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    ...overrides,
});

describe("filterChores", () => {
    const chores = [
        chore({ id: "a", assignedToId: "bob", tags: ["Cuisine"], dueDate: "2026-12-05T12:00:00.000Z" }),
        chore({ id: "b", assignedToId: "lea", tags: ["Ménage"], dueDate: "2026-12-10T12:00:00.000Z" }),
        chore({ id: "c", assignedToId: "bob", tags: ["Ménage", "Linge"], dueDate: "2026-12-20T12:00:00.000Z" }),
    ];
    const ids = (list: Chore[]) => list.map((c) => c.id);

    it("keeps everything without filters", () => {
        expect(ids(filterChores(chores, NO_FILTERS))).toEqual(["a", "b", "c"]);
    });

    it("filters by member", () => {
        expect(ids(filterChores(chores, { ...NO_FILTERS, memberId: "bob" }))).toEqual(["a", "c"]);
    });

    it("keeps the chores that have at least one of the selected tags", () => {
        expect(ids(filterChores(chores, { ...NO_FILTERS, tags: ["Cuisine", "Linge"] }))).toEqual(["a", "c"]);
    });

    it("filters by period, bounds included", () => {
        const period = { from: "2026-12-05", to: "2026-12-10" };
        expect(ids(filterChores(chores, { ...NO_FILTERS, period }))).toEqual(["a", "b"]);
    });

    it("combines the filters", () => {
        expect(ids(filterChores(chores, { ...NO_FILTERS, memberId: "bob", tags: ["Ménage"] }))).toEqual(["c"]);
    });
});

describe("groupByStatus", () => {
    it("splits by status and sorts each column by due date", () => {
        const input = [
            chore({ id: "late", dueDate: "2026-12-20T12:00:00.000Z" }),
            chore({ id: "doing", status: "in_progress" }),
            chore({ id: "early", dueDate: "2026-12-01T12:00:00.000Z" }),
            chore({ id: "finished", status: "done" }),
        ];

        const columns = groupByStatus(input);

        expect(columns.todo.map((c) => c.id)).toEqual(["early", "late"]);
        expect(columns.in_progress.map((c) => c.id)).toEqual(["doing"]);
        expect(columns.done.map((c) => c.id)).toEqual(["finished"]);
        expect(input[0].id).toBe("late");
    });
});

describe("dueLabel", () => {
    const now = new Date(2026, 11, 10, 9, 0);
    const at = (y: number, m: number, d: number) => new Date(y, m, d, 12, 0).toISOString();

    it("marks a past chore as late", () => {
        expect(dueLabel(chore({ dueDate: at(2026, 11, 8) }), now)).toEqual({ text: "En retard · Mar 8", short: "En retard", tone: "late" });
    });

    it("says today and tomorrow", () => {
        expect(dueLabel(chore({ dueDate: at(2026, 11, 10) }), now)).toEqual({ text: "Aujourd'hui", short: "Aujourd'hui", tone: "soon" });
        expect(dueLabel(chore({ dueDate: at(2026, 11, 11) }), now)).toEqual({ text: "Demain", short: "Demain", tone: "default" });
    });

    it("shows the day for later chores", () => {
        expect(dueLabel(chore({ dueDate: at(2026, 11, 12) }), now)).toEqual({ text: "Sam 12", short: "Sam 12", tone: "default" });
    });

    it("never marks a done chore as late", () => {
        expect(dueLabel(chore({ status: "done", dueDate: at(2026, 11, 8) }), now).tone).toBe("done");
    });
});

describe("applyChoreChange", () => {
    const list = [chore({ id: "a" }), chore({ id: "b" })];

    it("adds a created chore only once", () => {
        const created = chore({ id: "c" });
        const once = applyChoreChange(list, { type: "created", householdId: "h1", chore: created });
        const twice = applyChoreChange(once, { type: "created", householdId: "h1", chore: created });

        expect(twice.map((c) => c.id)).toEqual(["a", "b", "c"]);
    });

    it("replaces an updated chore", () => {
        const result = applyChoreChange(list, { type: "updated", householdId: "h1", chore: chore({ id: "a", name: "Vaisselle" }) });

        expect(result.find((c) => c.id === "a")?.name).toBe("Vaisselle");
    });

    it("removes a deleted chore", () => {
        const result = applyChoreChange(list, { type: "deleted", householdId: "h1", choreId: "a" });

        expect(result.map((c) => c.id)).toEqual(["b"]);
    });
});

describe("date helpers", () => {
    it("keeps the same local day there and back", () => {
        expect(toDayString(dayToIso("2026-12-24"))).toBe("2026-12-24");
    });
});

describe("tags", () => {
    const chores = [
        chore({ id: "a", tags: ["Ménage", "Jardin"] }),
        chore({ id: "b", tags: ["cuisine", "Ménage"] }),
        chore({ id: "c", tags: [] }),
    ];

    it("collects the tags used by the chores, once each, sorted", () => {
        expect(collectTags(chores)).toEqual(["cuisine", "Jardin", "Ménage"]);
    });

    it("offers the default tags first, then the custom ones", () => {
        expect(tagOptions(chores)).toEqual([...CHORE_TAGS, "cuisine", "Jardin"]);
    });
});

describe("reminder helpers", () => {
    it("builds the reminder time on the chore day and reads it back", () => {
        const iso = reminderAt("2026-12-10", "08:30");

        expect(toDayString(iso)).toBe("2026-12-10");
        expect(reminderTime(iso)).toBe("08:30");
    });

    it("notifies the chosen number of days before", () => {
        const remindAt = reminderAt("2026-12-10", "09:00");

        expect(notifyAt({ remindAt, notifyBeforeMinutes: 1440 }).toISOString()).toBe(reminderAt("2026-12-09", "09:00"));
    });
});
