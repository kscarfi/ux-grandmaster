import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { RevenueChart } from "./revenue-chart";

export const metadata = { title: "Overview" };

type Stat = { label: string; value: string; delta: number };

async function RecentOrders() {
  const orders = await db.order.findMany({ take: 5, orderBy: { createdAt: "desc" } });
  return (
    <ol className="space-y-2">
      {orders.length === 0 ? <li className="text-sm text-gray-500">No orders yet.</li> : null}
      {orders.map((order) => (
        <li key={order.id}>
          <Link href={`/orders/${order.id}`} className="hover:underline">{order.reference}</Link>
        </li>
      ))}
    </ol>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  const stats: Stat[] = [
    { label: "Revenue", value: "€ 12,430", delta: 4.2 },
    { label: "Orders", value: "318", delta: -1.1 },
  ];

  return (
    <main className="mx-auto max-w-5xl p-8">
      <header className="flex items-center gap-4">
        <Image src={session?.user.image ?? "/avatar.png"} alt="" width={40} height={40} className="rounded-full" />
        <h1 className="text-2xl font-semibold">Good morning, {session?.user.name}</h1>
        <Link href="#" className="ml-auto text-sm">What&apos;s new</Link>
      </header>
      <dl className="mt-8 grid grid-cols-2 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border p-4">
            <dt className="text-xs text-gray-500">{stat.label}</dt>
            <dd className={stat.delta > 0 ? "text-green-700" : "text-red-700"}>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-10 text-lg font-medium">Revenue</h3>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-gray-100" />}>
        <RevenueChart userId={session!.user.id} />
      </Suspense>
      <h3 className="mt-10 text-lg font-medium">Recent orders</h3>
      <Suspense fallback={<p>Loading orders…</p>}>
        <RecentOrders />
      </Suspense>
      <Link href="/orders" className="mt-4 inline-block text-sm underline">Click here</Link>
    </main>
  );
}
