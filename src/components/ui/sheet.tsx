"use client";

import * as React from "react";
import { Dialog as P } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Sheet = P.Root;
const SheetTrigger = P.Trigger;
const SheetClose = P.Close;
const SheetTitle = P.Title;
const SheetDescription = P.Description;

function SheetContent({ className, children, closeLabel = "Close", ...props }: React.ComponentProps<typeof P.Content> & { closeLabel?: string }) {
  return (
    <P.Portal>
      <P.Overlay className="fixed inset-0 z-50 bg-navy-900/40" />
      <P.Content
        className={cn("fixed inset-y-0 right-0 z-50 flex h-full w-[86%] max-w-sm flex-col gap-4 bg-background p-6 shadow-lifted", className)}
        {...props}
      >
        {children}
        <P.Close className="absolute right-4 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-secondary" aria-label={closeLabel}>
          <X className="size-5" />
        </P.Close>
      </P.Content>
    </P.Portal>
  );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle, SheetDescription };
