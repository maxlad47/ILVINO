import { Toaster as Sonner } from "sonner"

const Toaster = (props: React.ComponentProps<typeof Sonner>) => (
  <Sonner
    theme="light"
    position="bottom-center"
    offset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
    mobileOffset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
    toastOptions={{
      style: { background: "var(--foreground)", color: "var(--background)", border: 0, borderRadius: 14, fontSize: 15 },
      actionButtonStyle: { background: "transparent", color: "var(--background)", fontSize: 15, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3, height: 32 },
    }}
    {...props}
  />
)

export { Toaster }
