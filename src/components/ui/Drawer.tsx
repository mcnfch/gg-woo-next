export default function Drawer({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/40">
      <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t p-4 min-h-40">
        {children}
      </div>
    </div>
  );
}

