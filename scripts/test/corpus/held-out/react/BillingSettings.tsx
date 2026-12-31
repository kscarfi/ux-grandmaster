"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Download, Loader2, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const schema = z.object({ company: z.string().min(2), vat: z.string().optional() });
type Values = z.infer<typeof schema>;

interface Invoice {
  id: string;
  number: string;
  total: number;
  pdfUrl: string;
}

export function BillingSettings({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient();
  const [coupon, setCoupon] = useState("");
  const { data: invoices = [], isPending, isError } = useQuery<Invoice[]>({
    queryKey: ["invoices", workspaceId],
    queryFn: () => fetch(`/api/workspaces/${workspaceId}/invoices`).then((r) => r.json()),
  });

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { company: "", vat: "" } });

  const removeCard = useMutation({
    mutationFn: (id: string) => fetch(`/api/cards/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cards"] }),
    onError: (error: Error) => toast.error("Could not remove the card", { description: error.message }),
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Payment method</CardTitle>
          <Button size="icon" variant="ghost" onClick={() => removeCard.mutate(workspaceId)}>
            {removeCard.isPending ? <Loader2 className="animate-spin" /> : <Trash2 className="size-4" />}
          </Button>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <CreditCard className="size-5 text-muted-foreground" />
          <span className="text-sm">Visa ending in 4242</span>
          <span className="ml-auto text-[11px] uppercase text-muted-foreground">Default</span>
        </CardContent>
      </Card>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((values) => console.log(values))} className="space-y-4">
          <FormField
            control={form.control}
            name="company"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company name</FormLabel>
                <FormControl>
                  <Input placeholder="Acme Inc." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={form.formState.isSubmitting}>Save changes</Button>
        </form>
      </Form>

      <div className="flex gap-2">
        <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon code" className="max-w-xs" />
        <Button variant="secondary" disabled={!coupon}>Apply</Button>
      </div>

      <section>
        <h3 className="mb-2 font-medium">Invoices</h3>
        {isPending && <Skeleton className="h-24 w-full" />}
        {isError && <p role="alert">We could not load your invoices. Try again in a minute.</p>}
        <ul className="divide-y rounded-lg border">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="flex items-center gap-4 px-4 py-3">
              <span>{invoice.number}</span>
              <a href={invoice.pdfUrl} download aria-label={`Download invoice ${invoice.number}`}>
                <Download className="size-4" />
              </a>
              <Button variant="ghost" size="icon">
                <span className="sr-only">More actions for {invoice.number}</span>
                <MoreHorizontal className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-3 inline-flex items-center gap-1 text-sm focus:outline-none">
          <Plus className="size-4" /> Add billing email
        </button>
      </section>
    </div>
  );
}
