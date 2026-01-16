export default function Toast({ message }: { message: string }) {
  return (
    <div className="fixed bottom-4 right-4 bg-neutral-900 text-white text-sm px-3 py-2 rounded">
      {message}
    </div>
  );
}

