import { useMemo, useState } from "react";
import { Package, Search, Smile } from "lucide-react";
import EmojiPicker, { EmojiStyle, Theme } from "emoji-picker-react";
import { WorkspaceDialog } from "../common/WorkspaceDialog";
import { renderCollectionIcon } from "../../utils/iconRenderer";
import { useTranslation } from "react-i18next";
import { useThemeStore } from "../../stores";
import "./IconPicker.css";

const ICON_CATEGORIES: Record<string, string[]> = {
  general: [
    "Folder", "FolderOpen", "FolderHeart", "FolderCode", "FolderArchive",
    "FolderClosed", "FolderDot", "FolderInput", "FolderOutput", "FolderPlus",
    "BookOpen", "Book", "BookMarked", "BookCopy", "BookText",
    "BookHeart", "BookCheck",
    "Bookmark", "BookmarkCheck", "BookmarkPlus", "BookmarkX",
    "Heart", "HeartHandshake", "HeartPulse",
    "Star", "StarHalf", "Stars", "Sparkles",
    "Flag", "Tag", "Tags", "Hash", "AtSign",
    "Bell", "BellRing", "BellOff",
    "Pin", "PinOff", "Link", "Link2", "ExternalLink", "Globe", "Globe2",
    "Search", "Filter", "SlidersHorizontal",
    "LayoutGrid", "LayoutList", "LayoutDashboard",
    "Home", "House", "Archive", "Inbox", "Send", "Share2",
    "Eye", "EyeOff", "Lightbulb", "Megaphone",
  ],
  work: [
    "Briefcase", "BriefcaseBusiness", "Building", "Building2", "Factory",
    "Code", "Code2", "CodeXml", "Terminal", "SquareCode", "FileCode",
    "Database", "DatabaseZap", "ServerCog", "Server",
    "Settings", "Settings2", "Cog", "Wrench", "Hammer",
    "Calendar", "CalendarCheck", "CalendarClock", "CalendarDays",
    "Clock", "Timer", "Hourglass", "AlarmClock",
    "FileText", "FilePen", "FileCheck", "FileSearch", "Files",
    "ClipboardList", "ClipboardCheck", "ListTodo", "CheckSquare", "ListChecks",
    "BarChart", "BarChart2", "BarChart3", "LineChart", "PieChart", "TrendingUp",
    "Mail", "MailOpen", "MessageSquare", "MessageCircle", "Send",
    "Phone", "PhoneCall", "Video", "Users",
    "GraduationCap", "Award", "Trophy", "Medal",
    "Calculator", "Goal", "Target",
  ],
  personal: [
    "User", "UserCircle", "UserRound", "Users",
    "Home", "House", "Hotel", "DoorOpen",
    "Coffee", "Soup", "UtensilsCrossed", "Wine", "Beer", "Milk",
    "Pizza", "IceCream", "CakeSlice", "Cookie", "Cherry",
    "Music", "Music2", "Music4", "Headphones", "Radio", "Mic", "Disc",
    "Camera", "Image", "ImagePlay", "Film",
    "Gamepad", "Gamepad2", "Dice5", "Puzzle",
    "Heart", "Smile", "Laugh", "PartyPopper",
    "Baby", "PersonStanding", "HandHeart", "Handshake",
    "Shirt", "Watch", "Glasses", "Footprints",
    "Pencil", "PenLine", "NotebookPen", "Paintbrush", "Palette",
    "Bike", "Car", "Dumbbell",
  ],
  technology: [
    "Smartphone", "Tablet", "Laptop", "Monitor", "Tv",
    "Keyboard", "Mouse", "Printer", "HardDrive", "ScanLine",
    "Cpu", "MemoryStick", "Server", "Database", "Cloud",
    "Wifi", "WifiOff", "Bluetooth", "Usb", "BatteryFull",
    "Code", "Code2", "Terminal", "Bug", "GitBranch", "GitMerge", "GitFork",
    "Github", "Chrome",
    "Globe", "Globe2", "Network", "Share2", "Rss",
    "Shield", "ShieldCheck", "Lock", "Unlock", "Key", "Fingerprint",
    "Bot", "Zap", "CircuitBoard",
    "QrCode", "Barcode", "ScanQrCode",
    "Play", "Pause", "Rewind", "FastForward", "Volume2",
    "Webhook", "Workflow", "Boxes",
  ],
  travel: [
    "Map", "MapPin", "MapPinned", "Navigation", "Compass", "Route",
    "Plane", "PlaneTakeoff", "PlaneLanding", "Rocket",
    "Car", "CarFront", "Truck", "Bus", "Train", "TramFront",
    "Bike", "Ship", "Sailboat", "Anchor",
    "Mountain", "TreePine", "Tent", "MountainSnow",
    "Camera", "Luggage", "Backpack", "Ticket",
    "Hotel", "Landmark", "Church", "Castle",
    "Waves", "Sunset", "Sunrise",
    "Globe", "Globe2", "Earth",
  ],
  health: [
    "Stethoscope", "Pill", "Syringe", "Thermometer", "Activity",
    "HeartPulse", "Heart", "Brain", "Eye", "Ear", "Smile",
    "Dumbbell", "PersonStanding", "Bike",
    "Apple", "Salad", "Utensils", "UtensilsCrossed",
    "Droplets", "Wind", "Bone", "Accessibility",
    "BedDouble", "Moon", "Sun", "Clock",
    "Shield", "ShieldPlus", "Plus", "Cross",
    "Leaf", "Flower", "Sprout", "HandHeart",
  ],
  nature: [
    "Sun", "Sunrise", "Sunset", "Moon", "Star", "Stars", "Sparkles",
    "Cloud", "CloudRain", "CloudSnow", "CloudLightning", "Tornado", "Wind",
    "Snowflake", "Flame", "Droplets", "Waves",
    "Leaf", "Flower", "Flower2", "Clover", "Sprout",
    "TreePine", "TreeDeciduous", "Palmtree",
    "Mountain", "MountainSnow",
    "Bug", "Fish", "Bird", "Dog", "Cat", "Rabbit", "Squirrel",
    "Turtle", "Snail", "Worm", "Shell",
    "Banana", "Apple", "Cherry", "Grape", "Carrot",
    "Earth", "Globe", "Globe2",
  ],
  shopping: [
    "ShoppingCart", "ShoppingBag", "ShoppingBasket", "Store", "Warehouse",
    "CreditCard", "Wallet", "Banknote", "Coins", "DollarSign", "Euro",
    "Package", "Package2", "PackageOpen", "PackageCheck", "PackagePlus",
    "Gift",
    "Truck", "PartyPopper",
    "Tag", "Tags", "Percent", "TicketPercent", "Receipt",
    "Barcode", "QrCode", "Scale", "Ruler",
    "Shirt", "Watch", "Gem",
    "Home", "Sofa", "Lamp", "LampDesk", "Tv",
  ],
};

const CATEGORY_ORDER = Object.keys(ICON_CATEGORIES);
const POPULAR_ICONS = [...new Set(Object.values(ICON_CATEGORIES).flat())];

export type IconType = "emoji" | "lucide";

interface IconPickerProps {
  selectedIcon: string;
  onSelect: (iconName: string) => void;
  onClose: () => void;
}

export const IconPicker = ({
  selectedIcon,
  onSelect,
  onClose,
}: IconPickerProps) => {
  const { t } = useTranslation();
  const isDark = useThemeStore((s) => s.isDark);
  const [iconType, setIconType] = useState<IconType>(/^[A-Za-z]/.test(selectedIcon) ? "lucide" : "emoji");
  const [activeCategory, setActiveCategory] = useState("general");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredIcons = useMemo(() => {
    if (iconType !== "lucide") return [];
    return searchQuery.trim()
      ? POPULAR_ICONS.filter((name) => name.toLowerCase().includes(searchQuery.toLowerCase()))
      : ICON_CATEGORIES[activeCategory] ?? [];
  }, [iconType, searchQuery, activeCategory]);

  return (
    <WorkspaceDialog mobileSheet title={t("collections.collectionIcon")} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={iconType === "lucide"} className="settings-choice flex-1 justify-center gap-2 px-2 py-1.5" onClick={() => setIconType("lucide")}>
          <Package size={16} className="shrink-0" />{t("collections.lucideIcons")}
        </button>
        <button type="button" aria-pressed={iconType === "emoji"} className="settings-choice flex-1 justify-center gap-2 px-2 py-1.5" onClick={() => setIconType("emoji")}>
          <Smile size={16} className="shrink-0" />{t("collections.emojis")}
        </button>
      </div>
      {iconType === "lucide" && (
        <div className="pb-2">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden
            />
            <input
              type="text"
              className="workspace-input pl-9"
              placeholder={t("collections.searchIcons")}
              aria-label={t("collections.searchIcons")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      )}

      {iconType === "lucide" && !searchQuery && (
        <div
          className="flex gap-1 overflow-x-auto px-1 pt-1 pb-2"
          role="group"
          aria-label={t("collections.collectionIcon")}
        >
          {CATEGORY_ORDER.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                className={`control-target shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--selected)] text-[var(--accent)]"
                    : "text-[var(--muted)] hover:bg-[var(--subtle)]"
                }`}
                onClick={() => setActiveCategory(category)}
              >
                {t(`collections.iconCategories.${category}`)}
              </button>
            );
          })}
        </div>
      )}

      <div className="max-h-[50dvh] overflow-y-auto">
        {iconType === "lucide" ? (
          <div className="p-1">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--control-size-compact),1fr))] gap-2">
              {filteredIcons.map((iconName) => {
                const selected = selectedIcon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    title={iconName}
                    aria-label={iconName}
                    aria-pressed={selected}
                    onClick={() => onSelect(iconName)}
                    className={`control-target flex aspect-square items-center justify-center rounded-[var(--radius-control)] border transition-colors touch-manipulation ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--selected)]"
                        : "border-[var(--rule)] hover:bg-[var(--subtle)]"
                    }`}
                  >
                    {renderCollectionIcon(iconName, `size-5 shrink-0 ${selected ? "text-[var(--accent)]" : ""}`)}
                  </button>
                );
              })}
            </div>
            {filteredIcons.length === 0 && (
              <p className="py-12 text-center text-sm text-[var(--muted)]">
                {searchQuery ? t("collections.noSearchResults") : t("collections.noIcons")}
              </p>
            )}
          </div>
        ) : (
          <div className="collection-emoji-picker h-[50dvh]">
            <EmojiPicker
              onEmojiClick={({ emoji }) => onSelect(emoji)}
              width="100%"
              height="100%"
              theme={isDark ? Theme.DARK : Theme.LIGHT}
              emojiStyle={EmojiStyle.NATIVE}
              searchDisabled={false}
              skinTonesDisabled={false}
              previewConfig={{ showPreview: false }}
              searchPlaceHolder={t("collections.searchIcons")}
            />
          </div>
        )}
      </div>

    </WorkspaceDialog>
  );
};
