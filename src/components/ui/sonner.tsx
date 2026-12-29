import { Toaster as Sonner } from "sonner"

const Toaster = (props: React.ComponentProps<typeof Sonner>) => (
  <Sonner
    theme="dark"
    position="bottom-center"
    offset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
    mobileOffset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
    toastOptions={{
      style: { background: "var(--popover)", color: "var(--foreground)", border: "1px solid #7d5d33", borderRadius: 14, fontSize: 15 },
      actionButtonStyle: { background: "transparent", color: "var(--primary)", fontSize: 15, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3, height: 32 },
    }}
    {...props}
  />
)

export { Toaster }
