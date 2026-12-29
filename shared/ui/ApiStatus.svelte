<script lang="ts">
import { onMount } from "svelte";
import { z } from "zod";
import { apiRequest } from "../api/client.ts";
import { ApiProblemError } from "../api/errors.ts";

const views = {
  checking: { icon: "i-symbols:sync", text: "Đang kiểm tra kết nối máy chủ…" },
  ok: { icon: "i-symbols:cloud-done", text: "Đã kết nối máy chủ." },
  offline: { icon: "i-symbols:cloud-off", text: "Không có mạng hoặc máy chủ không phản hồi." },
  error: { icon: "i-symbols:error", text: "Máy chủ đang gặp lỗi." },
};

let status: keyof typeof views = $state("checking");
let requestId: string | undefined = $state();

async function check(): Promise<void> {
  try {
    await apiRequest({ path: "/api/v1/health", schema: z.unknown() });
    status = "ok";
    requestId = undefined;
  } catch (error) {
    const problem = error instanceof ApiProblemError ? error : undefined;
    status = problem?.status === 0 ? "offline" : "error";
    requestId = problem?.requestId;
  }
}

onMount(check);
</script>

<svelte:window ononline={check} onoffline={() => (status = "offline")} />

<p
  role="status"
  class="flex items-center gap-sm m-0 p-md rounded-md bg-surface-container text-on-surface-variant type-body-medium"
>
  <span class={views[status].icon} aria-hidden="true"></span>
  {views[status].text}
  {#if status === "error" && requestId}Mã yêu cầu: {requestId}{/if}
</p>
