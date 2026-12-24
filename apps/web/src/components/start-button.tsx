"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";

/** Goes straight in for someone signed in, and to sign-up for everyone else. */
export function StartButton() {
  const { me } = useAuth();
  return (
    <Button asChild size="lg">
      <Link href={me ? "/rehearsals/new" : "/register"}>Rehearse a change <ArrowRight /></Link>
    </Button>
  );
}

export function AccountLink() {
  const { me } = useAuth();
  return (
    <Button asChild variant="ghost">
      <Link href={me ? "/rehearsals" : "/login"}>{me ? "My rehearsals" : "Sign in"}</Link>
    </Button>
  );
}
