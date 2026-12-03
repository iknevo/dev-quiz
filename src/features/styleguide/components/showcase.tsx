"use client";

import { useState } from "react";

import { Kbd } from "@/components/common/kbd";
import { PixelFrame } from "@/components/common/pixel-frame";
import { SegmentedProgress } from "@/components/common/segmented-progress";
import { UserAvatar } from "@/components/common/user-avatar";
import * as Icons from "@/components/icons";
import { LogoMark } from "@/components/icons/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { useSfx } from "@/hooks/use-sfx";
import { SOUND_NAMES } from "@/services/sfx/sounds";
import { contrastRatio } from "@/utils/contrast";

const PALETTE = [
  ["night", "#1a1c2c"],
  ["plum", "#5d275d"],
  ["crimson", "#b13e53"],
  ["coral", "#ef7d57"],
  ["gold", "#ffcd75"],
  ["lime", "#a7f070"],
  ["green", "#38b764"],
  ["teal", "#257179"],
  ["navy", "#29366f"],
  ["royal", "#3b5dc9"],
  ["sky", "#41a6f6"],
  ["cyan", "#73eff7"],
  ["white", "#f4f4f4"],
  ["fog", "#94b0c2"],
  ["slate", "#566c86"],
  ["dusk", "#333c57"],
] as const;

/** 8×8 pixel face as an inline SVG, so the "with image" avatar needs no network. */
const SAMPLE_AVATAR = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#41a6f6"/><rect x="2" y="1" width="4" height="4" fill="#ffcd75"/><rect x="3" y="2" width="1" height="1" fill="#1a1c2c"/><rect x="5" y="2" width="1" height="1" fill="#1a1c2c"/><rect x="1" y="5" width="6" height="3" fill="#38b764"/></svg>'
)}`;

const CATEGORIES = [
  { label: "React", value: "react" },
  { label: "Next.js", value: "next" },
  { label: "Frontend", value: "frontend" },
  { label: "Backend", value: "backend" },
];

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "success",
  "accent",
  "link",
] as const;

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
      <h2 id={`${id}-title`} className="text-xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function StyleguideShowcase() {
  const { play, ready, muted } = useSfx();
  const [lastAnim, setLastAnim] = useState<"shake" | "pop" | null>(null);
  const [hp, setHp] = useState(7);

  return (
    <div className="flex flex-col gap-12">
      <Section id="palette" title="Palette · Sweetie 16">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {PALETTE.map(([name, hex]) => {
            const onNight = contrastRatio(hex, "#1a1c2c");
            const onWhite = contrastRatio(hex, "#f4f4f4");
            return (
              <div key={hex} className="pixel-shadow-sm border-pixel-shadow border-2">
                <div className="h-14" style={{ backgroundColor: hex }} />
                <div className="bg-card p-2 text-xs">
                  <p className="pixel-label">{name}</p>
                  <p className="text-muted-foreground font-mono">{hex}</p>
                  <p className="text-muted-foreground font-mono">
                    {onNight.toFixed(1)} / {onWhite.toFixed(1)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-muted-foreground text-sm">
          The numbers are contrast ratios against night and white. Text needs at least 4.5.
        </p>
      </Section>

      <Section id="type" title="Typography">
        <PixelFrame title="type.txt">
          <div className="flex flex-col gap-3">
            <h1 className="text-4xl">Level 1 · Pixel</h1>
            <h2 className="text-2xl">Level 2 · Pixel</h2>
            <h3 className="text-base">Level 3 · Pixel</h3>
            <p className="max-w-prose text-base">
              Body copy uses Geist, because explanations are long and need to be easy to read. The
              pixel font is reserved for chrome: headings, buttons, badges and the HUD.
            </p>
            <pre className="border-border bg-muted overflow-x-auto border-2 p-3 font-mono text-sm">
              {"const [state, dispatch] = useReducer(reducer, initialState);"}
            </pre>
            <p className="text-sm">
              Press <Kbd>1</Kbd> – <Kbd>4</Kbd> to answer, <Kbd>Enter</Kbd> for next.
            </p>
          </div>
        </PixelFrame>
      </Section>

      <Section id="buttons" title="Buttons">
        <div className="flex flex-wrap gap-4">
          {BUTTON_VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="xs">xs</Button>
          <Button size="sm">small</Button>
          <Button>default</Button>
          <Button size="lg">
            <Icons.PlayIcon data-icon="inline-start" />
            Start quiz
          </Button>
          <Button size="icon" aria-label="Settings" variant="outline">
            <Icons.SlidersIcon />
          </Button>
          <Button disabled>disabled</Button>
        </div>
      </Section>

      <Section id="forms" title="Form controls">
        <div className="grid gap-6 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="sg-email">Email</FieldLabel>
            <Input id="sg-email" type="email" placeholder="you@dev.io" />
            <FieldDescription>We&apos;ll send a magic link here.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="sg-cat">Category</FieldLabel>
            <Select items={CATEGORIES} defaultValue="react">
              <SelectTrigger id="sg-cat" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field className="md:col-span-2">
            <FieldLabel htmlFor="sg-expl">Explanation (markdown)</FieldLabel>
            <Textarea id="sg-expl" placeholder="Why is this the right answer?" />
          </Field>
          <div className="flex flex-col gap-4">
            <Label className="gap-3">
              <Checkbox defaultChecked /> Multiple correct answers
            </Label>
            <Label className="gap-3">
              <Switch defaultChecked /> Timed mode
            </Label>
            <Label className="gap-3">
              <Switch size="sm" /> Small switch
            </Label>
          </div>
          <RadioGroup defaultValue="medium" aria-label="Difficulty">
            {["easy", "medium", "hard"].map((d) => (
              <Label key={d} className="gap-3">
                <RadioGroupItem value={d} /> {d}
              </Label>
            ))}
          </RadioGroup>
        </div>
      </Section>

      <Section id="surfaces" title="Cards & frames">
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>React</CardTitle>
              <CardDescription>42 questions · 78% accuracy</CardDescription>
            </CardHeader>
            <CardContent>Hooks, rendering, state and effects.</CardContent>
            <CardFooter>
              <Button size="sm">Play</Button>
            </CardFooter>
          </Card>
          <PixelFrame title="question 3/10" tone="primary">
            <p>Which hook runs after every render by default?</p>
          </PixelFrame>
          <PixelFrame title="correct!" tone="success">
            <p className="text-success-strong">useEffect without a dependency array.</p>
          </PixelFrame>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Alert>
            <Icons.LightbulbIcon />
            <AlertTitle>Tip</AlertTitle>
            <AlertDescription>Review mistakes to bring them back into rotation.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <Icons.WarningIcon />
            <AlertTitle>Wrong answer</AlertTitle>
            <AlertDescription>The correct option was B.</AlertDescription>
          </Alert>
        </div>
      </Section>

      <Section id="progress" title="Progress & meters">
        <div className="grid gap-4 md:grid-cols-2">
          <Progress value={60} />
          <SegmentedProgress label="Questions answered" value={hp} max={10} />
          <SegmentedProgress
            label="Time left"
            value={hp * 3}
            max={30}
            segments={15}
            tone="warning"
          />
          <SegmentedProgress label="Accuracy" value={hp} max={10} tone="success" />
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setHp((v) => Math.max(0, v - 1))}>
            −1
          </Button>
          <Button size="sm" variant="outline" onClick={() => setHp((v) => Math.min(10, v + 1))}>
            +1
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {(["default", "secondary", "success", "destructive", "accent", "outline"] as const).map(
            (v) => (
              <Badge key={v} variant={v}>
                {v}
              </Badge>
            )
          )}
          <Skeleton className="h-6 w-32" />
        </div>
      </Section>

      <Section id="overlays" title="Tabs, overlays & menus">
        <Tabs defaultValue="play">
          <TabsList>
            <TabsTrigger value="play">Play</TabsTrigger>
            <TabsTrigger value="review">Review</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
          </TabsList>
          <TabsContent value="play" className="pt-2">
            Pick a category and start.
          </TabsContent>
          <TabsContent value="review" className="pt-2">
            Questions you missed come back here.
          </TabsContent>
          <TabsContent value="stats" className="pt-2">
            Accuracy per category.
          </TabsContent>
        </Tabs>
        <div className="flex flex-wrap gap-4">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Quit quiz?</DialogTitle>
                <DialogDescription>Your progress in this attempt will be lost.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Keep playing</DialogClose>
                <Button variant="destructive">Quit</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger render={<Button variant="outline" />}>Open sheet</SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription>Narrow down the question bank.</SheetDescription>
              </SheetHeader>
            </SheetContent>
          </Sheet>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />}>Menu</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuGroup>
                <DropdownMenuLabel>Account</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuItem>
                <Icons.UserIcon /> Profile <DropdownMenuShortcut>P</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icons.ChartIcon /> Stats
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">
                <Icons.LogoutIcon /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger render={<Button variant="outline" />}>Hover me</TooltipTrigger>
            <TooltipContent>Pixel tooltip</TooltipContent>
          </Tooltip>
        </div>
        <div className="flex flex-wrap gap-4">
          {(["success", "error", "warning", "info"] as const).map((type) => (
            <Button
              key={type}
              variant="secondary"
              size="sm"
              onClick={() =>
                toast.add({
                  type,
                  title: `${type[0]?.toUpperCase()}${type.slice(1)} toast`,
                  description: "Toasts use the built-in Base UI toast manager.",
                })
              }
            >
              {type} toast
            </Button>
          ))}
        </div>
      </Section>

      <Section id="avatars" title="Avatars">
        <div className="flex flex-wrap items-end gap-6 text-xs">
          {[
            { label: "No image", image: null },
            { label: "Broken image", image: "/does-not-exist.png" },
            { label: "With image", image: SAMPLE_AVATAR },
          ].map(({ label, image }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <span className="border-pixel-shadow pixel-shadow-sm size-10 border-2">
                <UserAvatar image={image} />
              </span>
              {label}
            </div>
          ))}
        </div>
      </Section>

      <Section id="table" title="Table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Answered</TableHead>
              <TableHead>Accuracy</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[
              ["React", 42, "78%", "published"],
              ["Next.js", 18, "64%", "published"],
              ["Backend", 7, "—", "draft"],
            ].map(([name, n, acc, status]) => (
              <TableRow key={String(name)}>
                <TableCell>{name}</TableCell>
                <TableCell>{n}</TableCell>
                <TableCell>{acc}</TableCell>
                <TableCell>
                  <Badge variant={status === "draft" ? "outline" : "success"}>{status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section id="icons" title="Icons">
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-12">
          <div className="border-border flex flex-col items-center gap-1 border-2 p-2">
            <LogoMark className="size-12" />
            <span className="text-[10px]">Logo</span>
          </div>
          {Object.entries(Icons).map(([name, Icon]) => (
            <div
              key={name}
              title={name}
              className="border-border flex flex-col items-center gap-1 border-2 p-2"
            >
              <Icon className="size-6" />
              <span className="w-full truncate text-center text-[10px]">
                {name.replace(/Icon$/, "")}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="sfx" title="Sound & motion">
        <p className="text-muted-foreground text-sm">
          Engine: {ready ? "ready" : "loads on first click"} · {muted ? "muted" : "sound on"}
        </p>
        <div className="flex flex-wrap gap-3">
          {SOUND_NAMES.map((name) => (
            <Button key={name} variant="secondary" onClick={() => play(name)}>
              <Icons.PlayIcon data-icon="inline-start" />
              {name}
            </Button>
          ))}
        </div>
        <Separator />
        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="destructive"
            onClick={() => {
              setLastAnim(null);
              requestAnimationFrame(() => setLastAnim("shake"));
              play("wrong");
            }}
          >
            Wrong (shake)
          </Button>
          <Button
            variant="success"
            onClick={() => {
              setLastAnim(null);
              requestAnimationFrame(() => setLastAnim("pop"));
              play("correct");
            }}
          >
            Correct (pop)
          </Button>
          <div
            className={
              lastAnim === "shake"
                ? "animate-shake"
                : lastAnim === "pop"
                  ? "animate-pop"
                  : undefined
            }
          >
            <PixelFrame title="answer">
              <span className="text-sm">B · useEffect</span>
            </PixelFrame>
          </div>
          <span className="pixel-label animate-blink text-sm">▮ insert coin</span>
        </div>
      </Section>
    </div>
  );
}
