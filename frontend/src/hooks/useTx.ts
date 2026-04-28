import { useQueryClient } from "@tanstack/react-query";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { toast } from "sonner";
import { EXPLORER } from "@/lib/chain";
import { useCallback, useState } from "react";

export function useTx() {
  const qc = useQueryClient();
  const { writeContractAsync } = useWriteContract();
  const [pending, setPending] = useState(false);
  const [hash, setHash] = useState<`0x${string}` | undefined>();
  useWaitForTransactionReceipt({ hash });

  const send = useCallback(async (args: any, label: string) => {
    setPending(true);
    try {
      const h = await writeContractAsync(args);
      setHash(h);
      toast.success(`${label} submitted`, {
        description: `View on explorer`,
        action: { label: "Open", onClick: () => window.open(`${EXPLORER}/tx/${h}`, "_blank") },
      });
      // Refetch all reads after a short delay (Rise is fast)
      setTimeout(() => qc.invalidateQueries(), 1500);
      setTimeout(() => qc.invalidateQueries(), 4000);
      return h;
    } catch (e: any) {
      const msg = e?.shortMessage ?? e?.message ?? "Transaction failed";
      toast.error(label + " failed", { description: msg.slice(0, 160) });
      throw e;
    } finally {
      setPending(false);
    }
  }, [writeContractAsync, qc]);

  return { send, pending };
}
