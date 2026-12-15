import { NextRequest, NextResponse } from "next/server";
import {
  deleteTransferBonus,
  listTransferBonuses,
  listUserBalances,
  updateUserBalance,
  upsertTransferBonus,
} from "@/lib/db";
import { CardProgramId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    bonuses: listTransferBonuses(),
    balances: listUserBalances(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.type === "balance") {
      updateUserBalance(body.card_program as CardProgramId, Number(body.points || 0));
    } else {
      upsertTransferBonus(
        body.card_program as CardProgramId,
        String(body.loyalty_program),
        Math.max(0, Math.min(100, Number(body.bonus_percent || 0))),
        body.expires_at ? String(body.expires_at) : null
      );
    }
    return NextResponse.json({
      bonuses: listTransferBonuses(),
      balances: listUserBalances(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Bonus id required" }, { status: 400 });
  }
  deleteTransferBonus(Number(id));
  return NextResponse.json({
    bonuses: listTransferBonuses(),
    balances: listUserBalances(),
  });
}
