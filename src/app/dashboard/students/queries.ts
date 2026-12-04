import { prisma } from "@/lib/db";
import { passBalanceLabel } from "@/lib/passes";

export type StudentRow = {
  name: string;
  email: string;
  phone: string | null;
  classesBooked: number;
  classesAttended: number;
  totalSpent: number;
  lastBookingAt: Date | null;
  upcoming: { className: string; startAt: Date; timezone: string } | null;
  // Their soonest-expiring usable class pack or membership.
  pass: { name: string; balance: string; expiresAt: Date } | null;
};

// No SQL groupBy here — Prisma's groupBy can't conditionally aggregate
// (e.g. "sum amount only where paymentStatus = PAID" within one group) and
// per-instructor booking volume is small enough that aggregating in JS
// over a single query is both simpler and plenty fast.
export async function getStudents(instructorId: string): Promise<StudentRow[]> {
  const now = new Date();
  const [bookings, passes] = await Promise.all([
    prisma.booking.findMany({
      where: { instructorId, status: "CONFIRMED" },
      include: { class: { select: { name: true, startAt: true, timezone: true } } },
      orderBy: { bookedAt: "desc" },
    }),
    prisma.pass.findMany({
      where: { instructorId, paymentStatus: "PAID" },
      include: { _count: { select: { bookings: true } } },
      orderBy: { expiresAt: "asc" },
    }),
  ]);

  const byEmail = new Map<string, StudentRow>();

  for (const b of bookings) {
    let row = byEmail.get(b.studentEmail);
    if (!row) {
      // First time we see this email — bookings are ordered by bookedAt
      // desc, so this is also their most recent contact info.
      row = {
        name: b.studentName,
        email: b.studentEmail,
        phone: b.studentPhone,
        classesBooked: 0,
        classesAttended: 0,
        totalSpent: 0,
        lastBookingAt: null,
        upcoming: null,
        pass: null,
      };
      byEmail.set(b.studentEmail, row);
    }

    row.classesBooked += 1;
    if (b.attended) row.classesAttended += 1;
    if (b.paymentStatus === "PAID") row.totalSpent += b.amount;

    if (b.class.startAt <= now) {
      if (!row.lastBookingAt || b.class.startAt > row.lastBookingAt) {
        row.lastBookingAt = b.class.startAt;
      }
    } else if (!row.upcoming || b.class.startAt < row.upcoming.startAt) {
      row.upcoming = {
        className: b.class.name,
        startAt: b.class.startAt,
        timezone: b.class.timezone,
      };
    }
  }

  // Pass purchases count towards what a student has spent, and someone who
  // bought a pack but hasn't booked yet still shows up.
  for (const p of passes) {
    let row = byEmail.get(p.studentEmail);
    if (!row) {
      row = {
        name: p.studentName,
        email: p.studentEmail,
        phone: p.studentPhone,
        classesBooked: 0,
        classesAttended: 0,
        totalSpent: 0,
        lastBookingAt: null,
        upcoming: null,
        pass: null,
      };
      byEmail.set(p.studentEmail, row);
    }
    row.totalSpent += p.amount;

    const left = p.credits === null ? null : p.credits - p._count.bookings;
    const usable = p.startsAt! <= now && p.expiresAt! > now && (left === null || left > 0);
    if (usable && !row.pass) {
      row.pass = { name: p.name, balance: passBalanceLabel({ left }), expiresAt: p.expiresAt! };
    }
  }

  return [...byEmail.values()].sort((a, b) => b.classesBooked - a.classesBooked);
}
