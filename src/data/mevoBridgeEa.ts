export const MEVO_BRIDGE_EA_MQ5 = `//+------------------------------------------------------------------+
//|                                                MevoBridgeEA.mq5  |
//|                    MEVO Institutional Trade Copier - MT5 Bridge  |
//|      Connects Exness / XM MT5 Terminals to Hosted MEVO Copier    |
//+------------------------------------------------------------------+
#property copyright "MEVO Trade Copier"
#property version   "1.00"
#property strict

#include <Trade\\Trade.mqh>

enum ENUM_BRIDGE_ROLE
{
   ROLE_SLAVE_RECEIVER = 0, // Slave: Poll MEVO Copier & Execute on Exness/XM
   ROLE_MASTER_SENDER  = 1  // Master: Push Chart/Vela Signals to MEVO Copier
};

input ENUM_BRIDGE_ROLE InpRole          = ROLE_SLAVE_RECEIVER; // EA Bridge Role
input string           InpCopierBaseUrl = "https://YOUR-CLOUD-RUN-URL"; // Hosted MEVO URL (no trailing /)
input string           InpWebhookSecret = "";                  // Optional MEVO_WEBHOOK_SECRET
input string           InpAccountId     = "EXNESS-01";         // Unique Account Label
input string           InpBrokerName    = "Exness";            // Broker (Exness / XM)
input string           InpMasterId      = "MA-77401";          // Master Pool ID
input int              InpPollMs        = 500;                 // Poll Interval (ms)
input double           InpLotMultiplier = 1.0;                 // Slave Lot Multiplier
input ulong            InpMagicNumber   = 77401;               // EA Magic Number
input string           InpSymbolSuffix  = "";                  // Broker Symbol Suffix (e.g. "m" or "#")

CTrade trade;
datetime lastBarTime = 0;

//+------------------------------------------------------------------+
int OnInit()
{
   trade.SetExpertMagicNumber(InpMagicNumber);
   trade.SetDeviationInPoints(30);
   EventSetMillisecondTimer(MathMax(250, InpPollMs));
   Print("MEVO Bridge EA initialized | Role=", EnumToString(InpRole), " | Account=", InpAccountId);
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
}

//+------------------------------------------------------------------+
double NormalizeVolumeForSymbol(const string sym, double rawLots)
{
   double minLot  = SymbolInfoDouble(sym, SYMBOL_VOLUME_MIN);
   double maxLot  = SymbolInfoDouble(sym, SYMBOL_VOLUME_MAX);
   double stepLot = SymbolInfoDouble(sym, SYMBOL_VOLUME_STEP);
   if(stepLot <= 0.0) stepLot = 0.01;
   double clipped = MathMax(minLot, MathMin(maxLot, rawLots));
   int digits = (int)MathMax(0, -MathFloor(MathLog10(stepLot)));
   return NormalizeDouble(MathFloor(clipped / stepLot + 1e-8) * stepLot, digits);
}

//+------------------------------------------------------------------+
string ResolveBrokerSymbol(const string baseSym)
{
   string candidate = baseSym + InpSymbolSuffix;
   if(SymbolSelect(candidate, true)) return candidate;
   if(SymbolSelect(baseSym, true)) return baseSym;
   return candidate;
}

//+------------------------------------------------------------------+
void SendAck(const string signalId, const string status, const ulong ticket, const double price, const string errMsg)
{
   string url = InpCopierBaseUrl + "/api/ea/ack";
   string headers = "Content-Type: application/json\\r\\n";
   if(StringLen(InpWebhookSecret) > 0)
      headers += "x-mevo-secret: " + InpWebhookSecret + "\\r\\n";

   string body = StringFormat(
      "{\\"signalId\\":\\"%s\\",\\"accountId\\":\\"%s\\",\\"broker\\":\\"%s\\",\\"status\\":\\"%s\\",\\"mt5Ticket\\":\\"%I64u\\",\\"fillPrice\\":%.5f,\\"equity\\":%.2f,\\"balance\\":%.2f,\\"error\\":\\"%s\\"}",
      signalId, InpAccountId, InpBrokerName, status, ticket, price,
      AccountInfoDouble(ACCOUNT_EQUITY), AccountInfoDouble(ACCOUNT_BALANCE), errMsg
   );

   char postData[];
   char result[];
   string resHeaders;
   StringToCharArray(body, postData, 0, StringLen(body));
   WebRequest("POST", url, headers, 3000, postData, result, resHeaders);
}

//+------------------------------------------------------------------+
void ExecuteQueuedCommand(const string signalId, const string baseSym, const string side, const double rawLots, const double sl, const double tp)
{
   string sym = ResolveBrokerSymbol(baseSym);
   if(!SymbolInfoInteger(sym, SYMBOL_SELECT))
   {
      SendAck(signalId, "FAILED", 0, 0.0, "Symbol not found: " + sym);
      return;
   }

   int digits = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   double slNorm = sl > 0.0 ? NormalizeDouble(sl, digits) : 0.0;
   double tpNorm = tp > 0.0 ? NormalizeDouble(tp, digits) : 0.0;

   if(side == "CLOSE")
   {
      int closed = 0;
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong posTicket = PositionGetTicket(i);
         if(posTicket > 0 && PositionGetString(POSITION_SYMBOL) == sym)
         {
            if(trade.PositionClose(posTicket)) closed++;
         }
      }
      SendAck(signalId, "EXECUTED", 0, 0.0, StringFormat("Closed %d position(s)", closed));
      return;
   }

   double lots = NormalizeVolumeForSymbol(sym, rawLots * InpLotMultiplier);
   bool ok = false;
   if(side == "BUY")
      ok = trade.Buy(lots, sym, 0.0, slNorm, tpNorm, "MEVO:" + signalId);
   else if(side == "SELL")
      ok = trade.Sell(lots, sym, 0.0, slNorm, tpNorm, "MEVO:" + signalId);

   if(ok && (trade.ResultRetcode() == TRADE_RETCODE_DONE || trade.ResultRetcode() == TRADE_RETCODE_PLACED))
   {
      SendAck(signalId, "EXECUTED", trade.ResultOrder(), trade.ResultPrice(), "");
   }
   else
   {
      SendAck(signalId, "FAILED", 0, 0.0, StringFormat("Retcode %d: %s", trade.ResultRetcode(), trade.ResultRetcodeDescription()));
   }
}

//+------------------------------------------------------------------+
void PollCopierQueue()
{
   string url = StringFormat(
      "%s/api/ea/poll?accountId=%s&broker=%s&equity=%.2f&balance=%.2f&positions=%d&format=csv",
      InpCopierBaseUrl, InpAccountId, InpBrokerName,
      AccountInfoDouble(ACCOUNT_EQUITY), AccountInfoDouble(ACCOUNT_BALANCE), PositionsTotal()
   );

   string headers = "";
   if(StringLen(InpWebhookSecret) > 0)
      headers = "x-mevo-secret: " + InpWebhookSecret + "\\r\\n";

   char postData[];
   char result[];
   string resHeaders;
   int status = WebRequest("GET", url, headers, 3000, postData, result, resHeaders);
   if(status != 200)
   {
      if(status == -1)
         Print("WebRequest blocked. Add ", InpCopierBaseUrl, " in MT5 Tools -> Options -> Expert Advisors.");
      return;
   }

   string payload = CharArrayToString(result);
   if(StringLen(payload) == 0) return;

   string lines[];
   int count = StringSplit(payload, '\\n', lines);
   for(int i = 0; i < count; i++)
   {
      string line = lines[i];
      StringTrimLeft(line);
      StringTrimRight(line);
      if(StringLen(line) == 0) continue;

      string cols[];
      if(StringSplit(line, '|', cols) >= 4)
      {
         string sigId = cols[0];
         string sym   = cols[1];
         string side  = cols[2];
         double lots  = StringToDouble(cols[3]);
         double sl    = ArraySize(cols) > 4 ? StringToDouble(cols[4]) : 0.0;
         double tp    = ArraySize(cols) > 5 ? StringToDouble(cols[5]) : 0.0;
         ExecuteQueuedCommand(sigId, sym, side, lots, sl, tp);
      }
   }
}

//+------------------------------------------------------------------+
void OnTimer()
{
   if(InpRole == ROLE_SLAVE_RECEIVER)
   {
      PollCopierQueue();
   }
}

//+------------------------------------------------------------------+
//| Helper for Master Role: Call PushSignalToCopier when Vela fires  |
//+------------------------------------------------------------------+
void PushSignalToCopier(const string sym, const string side, const double lots, const double sl = 0.0, const double tp = 0.0)
{
   string url = InpCopierBaseUrl + "/api/webhook/signal";
   string headers = "Content-Type: application/json\\r\\n";
   if(StringLen(InpWebhookSecret) > 0)
      headers += "x-mevo-secret: " + InpWebhookSecret + "\\r\\n";

   string body = StringFormat(
      "{\\"symbol\\":\\"%s\\",\\"side\\":\\"%s\\",\\"lots\\":%.2f,\\"sl\\":%.5f,\\"tp\\":%.5f,\\"masterId\\":\\"%s\\",\\"source\\":\\"Vela Master EA\\"}",
      sym, side, lots, sl, tp, InpMasterId
   );

   char postData[];
   char result[];
   string resHeaders;
   StringToCharArray(body, postData, 0, StringLen(body));
   WebRequest("POST", url, headers, 3000, postData, result, resHeaders);
}
//+------------------------------------------------------------------+
`;
