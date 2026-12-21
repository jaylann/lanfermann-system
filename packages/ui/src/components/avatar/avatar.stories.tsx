import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";

import { Avatar, AvatarFallback, AvatarImage } from "./avatar";

const meta = {
  title: "Components/Avatar",
  component: Avatar,
  parameters: { visual: { viewport: { width: 420, height: 120 } } },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

// A tiny inline picture, so the story needs no network.
const PICTURE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#c9b79c"/><circle cx="24" cy="19" r="9" fill="#7a5c3e"/><path d="M6 48c2-12 10-17 18-17s16 5 18 17z" fill="#5f50d0"/></svg>',
  );

/** Initials until the picture has loaded, or when there is none. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar size="sm">
        <AvatarFallback>JL</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>SM</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>BK</AvatarFallback>
      </Avatar>
      <Avatar size="xl">
        <AvatarFallback>MM</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarImage src={PICTURE} />
        <AvatarFallback>MM</AvatarFallback>
      </Avatar>
      <Avatar size="xl">
        <AvatarImage src={PICTURE} />
        <AvatarFallback>MM</AvatarFallback>
      </Avatar>
    </div>
  ),
};

/**
 * With a `name` and nothing inside, the avatar shows the name's initials by the one rule
 * (`initialsOf`): first and last word, one letter each.
 */
export const FromName: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar name="Maria Huber" />
      <Avatar name="Cher" />
      <Avatar name="Anna-Lena von der Heide" />
    </div>
  ),
};

// A project's icon, drawn inline: a loaf on the bakery's indigo.
const PROJECT_ICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#5f50d0"/><path d="M11 31c0-9 6-15 13-15s13 6 13 15v3H11z" fill="#f2c27b"/><path d="M18 23l2 6M24 21v8M30 23l-2 6" stroke="#b8864f" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
  );

const sizes = ["sm", "md", "lg", "xl"] as const;

/**
 * A person is round, a project square, rounded like an app icon (`shape="square"`). Each from a
 * `name` and a `src`: the picture where there is one, the initials where there is none.
 */
export const Shapes: Story = {
  parameters: { visual: { viewport: { width: 460, height: 150 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        {sizes.map((size) => (
          <Avatar key={size} size={size} name="Maria Huber" src={PICTURE} />
        ))}
        {sizes.map((size) => (
          <Avatar key={size} size={size} name="Jonas Klein" />
        ))}
      </div>
      <div className="flex items-center gap-4">
        {sizes.map((size) => (
          <Avatar key={size} size={size} shape="square" name="Backstube Huber" src={PROJECT_ICON} />
        ))}
        {sizes.map((size) => (
          <Avatar key={size} size={size} shape="square" name="Website Kowalski" />
        ))}
      </div>
    </div>
  ),
};

/**
 * Pending Justin: the square's corner grows with its size (5, 6, 8 and 10px, about a fifth of
 * the side, as an app icon's does), above; or one corner of 8px at every size, as the hub draws
 * its project icons, below.
 */
export const SquareCorners: Story = {
  parameters: { visual: { viewport: { width: 460, height: 190 } } },
  render: () => (
    <div className="flex flex-col gap-4">
      {[
        { label: "Mitwachsende Ecke: 5, 6, 8 und 10 px", className: undefined },
        { label: "Feste Ecke: 8 px", className: "rounded-md" },
      ].map((row) => (
        <div key={row.label} className="flex flex-col gap-2">
          <p className="text-sm text-fg-muted">{row.label}</p>
          <div className="flex items-center gap-4">
            {sizes.map((size) => (
              <Avatar
                key={size}
                size={size}
                shape="square"
                name="Backstube Huber"
                src={PROJECT_ICON}
                className={row.className}
              />
            ))}
            {sizes.map((size) => (
              <Avatar
                key={size}
                size={size}
                shape="square"
                name="Website Kowalski"
                className={row.className}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};

/**
 * Beside its name, as in a row or on a button: the avatar says nothing, so the button is named
 * „Maria Huber“, not „MH Maria Huber“. Its presence is still said, in words („Online“).
 */
export const BesideAName: Story = {
  parameters: { visual: { viewport: { width: 420, height: 160 } } },
  render: () => (
    <div className="flex flex-col items-start gap-2">
      <Button variant="quiet">
        <Avatar size="sm" name="Maria Huber" src={PICTURE} />
        Maria Huber
      </Button>
      <Button variant="quiet">
        <Avatar size="sm" name="Jonas Klein" />
        Jonas Klein
      </Button>
      <p className="flex items-center gap-2 text-sm text-fg-body">
        <Avatar size="sm" name="Lena Fischer" presence="online" />
        Lena Fischer hat das Angebot freigegeben.
      </p>
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Maria Huber" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Jonas Klein" })).toBeVisible();
    // The initials are seen, not read.
    await expect(canvas.getByText("JK")).toBeVisible();
    await expect(canvas.queryAllByRole("img")).toHaveLength(0);
    await expect(canvas.getByText("Online")).toHaveClass("sr-only");
  },
};

/**
 * Alone, with no name beside it: an `aria-label` makes it one image of that name, whether the
 * picture or the initials show, its presence in brackets after the name.
 */
export const Alone: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar size="lg" name="Maria Huber" src={PICTURE} aria-label="Maria Huber" />
      <Avatar size="lg" name="Jonas Klein" aria-label="Jonas Klein" presence="away" />
      <Avatar
        size="lg"
        shape="square"
        name="Backstube Huber"
        src={PROJECT_ICON}
        aria-label="Backstube Huber"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const names = canvas.getAllByRole("img").map((image) => image.getAttribute("aria-label"));
    await expect(names).toEqual(["Maria Huber", "Jonas Klein (abwesend)", "Backstube Huber"]);
    await expect(canvas.getByRole("img", { name: "Jonas Klein (abwesend)" })).toBeVisible();
    // The words beside the dot are in the name, so they are not said a second time.
    await expect(canvas.queryByText("Abwesend")).toBeNull();
  },
};

/**
 * As a test: a picture from `src` is asked for without a referrer and takes the initials'
 * place once it has loaded; one that cannot be loaded, and none at all, leave the initials.
 */
export const PictureFromSource: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar name="Maria Huber" src={PICTURE} />
      <Avatar name="Jonas Klein" src="data:image/png;base64,AAAA" shape="square" />
      <Avatar name="Lena Fischer" src={null} />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.queryByText("MH")).toBeNull());
    const pictures = canvasElement.querySelectorAll('[data-slot="avatar-image"]');
    await expect(pictures).toHaveLength(1);
    await expect(pictures[0]).toHaveAttribute("src", PICTURE);
    await expect(pictures[0]).toHaveAttribute("referrerpolicy", "no-referrer");
    await expect(canvas.getByText("JK")).toBeVisible();
    await expect(canvas.getByText("LF")).toBeVisible();
  },
};
