import { floorUnits } from "./price-math.js?v=40d387cb";

export const MARK = {
  None: 0,
  Limit: 1,
  Stop: 2,
  TakeProfit: 3,
  StopLoss: 4
};

export function ladderEdges(bestBidUnits, bestAskUnits, stepUnits) {
  const bidLevel = floorUnits(bestBidUnits, stepUnits);
  const askLevel = floorUnits(bestAskUnits, stepUnits);
  const same = askLevel === bidLevel;
  const bidRow = same ? askLevel - stepUnits : bidLevel;
  return { bidLevel, askLevel, same, bidRow };
}

/** Клик в зоне Ватаги: лимит только там, где заявка может лежать в стакане. */
export function clickKind(side, levelUnits, bidLevel, askLevel, stopArmed) {
  const crosses = side === "Buy" ? levelUnits >= askLevel : levelUnits <= bidLevel;
  if (crosses && stopArmed) return "stop";
  if (crosses) return "market";
  return "limit";
}

export function protectionRole(levelUnits, bidRow, askLevel, positionQty) {
  if (!(positionQty > 0) && !(positionQty < 0)) return null;
  if (positionQty > 0) {
    if (levelUnits <= bidRow) return "StopLoss";
    if (levelUnits >= askLevel) return "TakeProfit";
    return null;
  }
  if (levelUnits >= askLevel) return "StopLoss";
  if (levelUnits <= bidRow) return "TakeProfit";
  return null;
}

export function strongerMark(current, next) {
  return MARK[current] > MARK[next] ? current : next;
}
