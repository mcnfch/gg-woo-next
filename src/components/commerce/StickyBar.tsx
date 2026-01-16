import Button from "@/components/ui/Button";

export default function StickyBar() {
  return (
    <div className="fixed bottom-0 left-0 right-0 border-t bg-white p-3 flex items-center justify-between">
      <div className="text-sm text-neutral-600">Delivery & returns (Placeholder)</div>
      <Button>Add to Bag</Button>
    </div>
  );
}

