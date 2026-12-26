import { DEMO_NOW_ISO } from "./format";
import type { BidPilotState, FixAction, Personnel, Tender } from "./types";

interface FixContext {
  actor?: string;
  at?: string;
}

function updateTender(
  state: BidPilotState,
  tenderId: string,
  updater: (tender: Tender) => Tender,
): BidPilotState {
  return {
    ...state,
    tenders: state.tenders.map((t) => (t.id === tenderId ? updater(t) : t)),
  };
}

/**
 * Pure state transition for every corrective action the AI can recommend.
 * Shared by the store (real actions) and the engine (what-if simulation).
 */
export function applyFixToState(
  state: BidPilotState,
  fix: FixAction,
  ctx: FixContext = {},
): BidPilotState {
  const at = ctx.at ?? DEMO_NOW_ISO;
  const actor = ctx.actor ?? "Người dùng";

  switch (fix.type) {
    case "verify_person_cert": {
      const company = {
        ...state.company,
        personnel: state.company.personnel.map((p) =>
          p.id === fix.personId
            ? {
                ...p,
                certificate: {
                  type: fix.certType,
                  name: fix.certName,
                  number: fix.number ?? `CC-${p.id.toUpperCase()}-${new Date(at).getFullYear()}`,
                  issuedDate: at.slice(0, 10),
                  expiryDate: fix.expiryDate,
                  verified: true,
                },
                note: undefined,
              }
            : p,
        ),
      };
      return { ...state, company };
    }

    case "renew_certificate": {
      const company = {
        ...state.company,
        certificates: state.company.certificates.map((c) =>
          c.id === fix.certId
            ? {
                ...c,
                expiryDate: fix.newExpiry,
                verified: true,
                note: fix.note ?? `Đã gia hạn, hiệu lực đến ${fix.newExpiry}.`,
              }
            : c,
        ),
      };
      return { ...state, company };
    }

    case "add_personnel": {
      const person: Personnel = {
        ...fix.person,
        id: fix.person.id || `n-${Date.now().toString(36)}`,
      };
      return {
        ...state,
        company: { ...state.company, personnel: [...state.company.personnel, person] },
      };
    }

    case "add_certificate": {
      return {
        ...state,
        company: {
          ...state.company,
          certificates: [...state.company.certificates, fix.certificate],
        },
      };
    }

    case "add_joint_venture": {
      const exists = state.jointVentures.some(
        (j) => j.tenderId === fix.tenderId && j.partnerId === fix.partnerId,
      );
      if (exists) return state;
      return {
        ...state,
        jointVentures: [
          ...state.jointVentures,
          {
            id: `jv-${fix.tenderId}-${fix.partnerId}-${state.jointVentures.length}`,
            tenderId: fix.tenderId,
            partnerId: fix.partnerId,
            note: fix.note,
            createdAt: at,
          },
        ],
      };
    }

    case "remove_joint_venture": {
      return {
        ...state,
        jointVentures: state.jointVentures.filter((j) => j.id !== fix.jointVentureId),
      };
    }

    case "set_checklist": {
      return updateTender(state, fix.tenderId, (t) => ({
        ...t,
        checklist: {
          ...t.checklist,
          [fix.docKey]: {
            status: "ready",
            note: fix.note,
            evidence: fix.evidence,
          },
        },
      }));
    }

    case "confirm_requirement": {
      return updateTender(state, fix.tenderId, (t) => ({
        ...t,
        overrides: {
          ...t.overrides,
          [fix.requirementId]: {
            status: fix.status,
            note: fix.note,
            at,
            by: actor,
          },
        },
      }));
    }

    default:
      return state;
  }
}
