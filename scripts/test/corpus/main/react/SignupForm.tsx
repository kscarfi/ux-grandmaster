import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter an email like name@example.com"),
  password: z.string().min(12, "Use at least 12 characters"),
});

type FormValues = z.infer<typeof schema>;

export default function SignupForm({ onDone }: { onDone: (id: string) => void }) {
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid },
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: "onChange" });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error(await res.text());
      onDone((await res.json()).id);
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "Something went wrong");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <h1 className="text-2xl font-bold">Create your account</h1>

      <input
        {...register("fullName")}
        placeholder="Full name"
        className="w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-blue-500"
      />
      {errors.fullName && <p className="text-sm text-red-600">{errors.fullName.message}</p>}

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Email</span>
        <input {...register("email")} type="email" placeholder="name@example.com" className="w-full rounded-md border px-3 py-2" />
      </label>
      {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}

      <div className="relative">
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
        <input
          id="password"
          type={show ? "text" : "password"}
          placeholder="At least 12 characters"
          className="w-full rounded-md border px-3 py-2"
          {...register("password")}
        />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-8">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      {serverError && <p role="alert" className="text-sm text-red-600">{serverError}</p>}

      <button type="submit" disabled={!isValid || isSubmitting} className="w-full rounded-md bg-black py-2 text-white">
        {isSubmitting ? "Submitting..." : "Submit"}
      </button>
      <p className="text-center text-xs text-zinc-500">
        By signing up you accept the <a href="#" className="underline">terms</a>.
      </p>
    </form>
  );
}
