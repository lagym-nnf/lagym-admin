"use client";

import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function Header({ title, description, actions }: HeaderProps) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-blush bg-white px-6">
      <div>
        <h1 className="text-2xl font-bold text-charcoal font-display">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-warm-gray mt-1">{description}</p>
        )}
      </div>
      <div className="flex items-center space-x-4">
        {actions}
        <Button variant="ghost" size="icon" className="text-warm-gray hover:text-rose hover:bg-rose/5">
          <Bell className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
