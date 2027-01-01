import { z } from "zod";
import { TRPCError } from "@trpc/server";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";

export const paymentsRouter = createTRPCRouter({
  /**
   * Accept is free under the success-fee model. This route no longer creates a charge.
   */
  createLeadAcceptanceIntent: publicProcedure
    .input(
      z.object({
        leadId: z.string().min(1),
        tradesmanEmail: z.string().email(),
        tradesmanName: z.string().min(1).max(200),
      }),
    )
    .mutation(async () => {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message:
          "Accepting a lead is free. No job, no fee. Card payment is not taken at accept.",
      });
    }),
});
