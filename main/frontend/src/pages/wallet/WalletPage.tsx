import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Coins,
  ArrowDownToLine,
  ArrowUpFromLine,
  Wallet,
  CreditCard,
  Activity,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useStablecoinConversion } from "@/hooks/useStablecoinConversion";
import { formatCurrency } from "@/lib/currency";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  timestamp: string;
  balanceAfter: number;
}

export function WalletPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { preferredCurrency, formatTokens, formatConvertedTokens, balance, isLoading: isBalanceLoading, addMoney, withdrawMoney } =
    useStablecoinConversion();

  const [walletBalance, setWalletBalance] = useState<number>(balance);
  const [isLoading, setIsLoading] = useState(isBalanceLoading);
  const [addAmount, setAddAmount] = useState<string>("");
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);

  // Sync wallet balance with hook
  useEffect(() => {
    setWalletBalance(balance);
    setIsLoading(isBalanceLoading);
  }, [balance, isBalanceLoading]);

  const parseAmount = (value: string) => {
    const normalized = value.trim();
    if (!normalized) return 0;
    const num = Number(normalized);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.floor(num);
  };

  const fetchWalletBalance = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const response = await api.get(
        `/api/financials/stablecoin/balance/${user.id}`
      );
      const payload = response?.data?.data ?? response?.data;
      const balance = Number(payload?.balance ?? 0);
      setWalletBalance(Number.isFinite(balance) ? balance : 0);
    } catch (error) {
      console.error("Failed to load wallet balance", error);
      toast.error("Unable to load wallet balance");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTransactions = async () => {
    if (!user?.id) return;
    setIsLoadingTransactions(true);
    try {
      const response = await api.get(
        `/api/financials/stablecoin/transactions/${user.id}`
      );
      const list = response?.data?.data ?? response?.data ?? [];
      setTransactions(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error("Failed to load transactions", error);
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  useEffect(() => {
    fetchWalletBalance();
    fetchTransactions();
  }, [user?.id]);

  const handleAddMoney = async () => {
    const amount = parseAmount(addAmount);
    if (!amount || !user?.id) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsProcessing(true);
    try {
      const success = await addMoney(amount, preferredCurrency);
      
      if (success) {
        toast.success(`Successfully added ${formatCurrency(amount, preferredCurrency)} to your wallet`);
        setAddAmount("");
        await fetchWalletBalance(); // Refresh balance
        await fetchTransactions();
      } else {
        toast.error("Failed to add money to wallet");
      }
    } catch (error: any) {
      console.error("Add money failed:", error);
      toast.error(error.message || "Failed to add money to wallet");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseAmount(withdrawAmount);
    if (!amount || !user?.id) {
      toast.error("Please enter a valid amount");
      return;
    }

    setIsProcessing(true);
    try {
      const success = await withdrawMoney(amount, preferredCurrency);
      
      if (success) {
        toast.success(`Successfully withdrew ${formatCurrency(amount, preferredCurrency)} from your wallet`);
        setWithdrawAmount("");
        await fetchWalletBalance(); // Refresh balance
        await fetchTransactions();
      } else {
        toast.error("Failed to withdraw from wallet");
      }
    } catch (error: any) {
      console.error("Withdrawal failed:", error);
      toast.error(error.message || "Failed to withdraw from wallet");
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">My Wallet</h1>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardContent className="pt-6">
              <div className="animate-pulse space-y-4">
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                <div className="h-12 bg-gray-200 rounded w-3/4"></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Wallet className="h-8 w-8" />
            My Wallet
          </h1>
          <p className="text-muted-foreground">
            Manage your CashCached tokens
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            fetchWalletBalance();
            fetchTransactions();
          }}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Wallet Balance Card */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5" />
            Wallet Balance
          </CardTitle>
          <CardDescription>Your available CashCached tokens</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="text-4xl font-bold">
              {formatConvertedTokens(walletBalance, preferredCurrency)}
            </div>
            <div className="text-xl text-muted-foreground">
              Available Balance
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add/Withdraw Money Tabs */}
      <Tabs defaultValue="add" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="add">Add Money</TabsTrigger>
          <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
        </TabsList>

        <TabsContent value="add" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowDownToLine className="h-5 w-5" />
                Add Money to Wallet
              </CardTitle>
              <CardDescription>
                Top up your wallet with CashCached tokens
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="add-amount">Amount ({preferredCurrency})</Label>
                <Input
                  id="add-amount"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Enter amount"
                  value={addAmount}
                  onChange={(e) => setAddAmount(e.target.value)}
                  disabled={isProcessing}
                />
                {parseAmount(addAmount) > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Will be added: {formatCurrency(parseAmount(addAmount), preferredCurrency)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[5000, 10000, 50000].map((amount) => (
                  <Button
                    key={amount}
                    variant="outline"
                    size="sm"
                    onClick={() => setAddAmount(String(amount))}
                    disabled={isProcessing}
                  >
                    {formatCurrency(amount, preferredCurrency)}
                  </Button>
                ))}
              </div>

              <Button
                className="w-full"
                onClick={handleAddMoney}
                disabled={isProcessing || parseAmount(addAmount) <= 0}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                {isProcessing ? "Processing..." : "Add Money"}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                Tokens will be instantly credited to your wallet
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="withdraw" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpFromLine className="h-5 w-5" />
                Withdraw from Wallet
              </CardTitle>
              <CardDescription>
                Withdraw funds from your wallet
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="withdraw-amount">Amount ({preferredCurrency})</Label>
                <Input
                  id="withdraw-amount"
                  type="number"
                  min="1"
                  step="1"
                  max={walletBalance}
                  placeholder="Enter amount"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  disabled={isProcessing}
                />
                {parseAmount(withdrawAmount) > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Will be withdrawn: {formatCurrency(parseAmount(withdrawAmount), preferredCurrency)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[5000, 10000, walletBalance].map((amount, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    onClick={() => setWithdrawAmount(String(Math.floor(amount)))}
                    disabled={isProcessing || amount <= 0}
                  >
                    {idx === 2 ? "All" : formatCurrency(amount, preferredCurrency)}
                  </Button>
                ))}
              </div>

              <Button
                className="w-full"
                variant="destructive"
                onClick={handleWithdraw}
                disabled={
                  isProcessing ||
                  parseAmount(withdrawAmount) <= 0 ||
                  parseAmount(withdrawAmount) > walletBalance
                }
              >
                <ArrowUpFromLine className="h-4 w-4 mr-2" />
                {isProcessing ? "Processing..." : "Withdraw"}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                Available balance: {formatTokens(walletBalance)}
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Transactions
          </CardTitle>
          <CardDescription>Your wallet transaction history</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingTransactions ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No transactions yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.slice(0, 10).map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-full ${
                        txn.type === "CREDIT"
                          ? "bg-green-100 text-green-600"
                          : "bg-red-100 text-red-600"
                      }`}
                    >
                      {txn.type === "CREDIT" ? (
                        <ArrowDownToLine className="h-4 w-4" />
                      ) : (
                        <ArrowUpFromLine className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{txn.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(txn.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-semibold ${
                        txn.type === "CREDIT"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {txn.type === "CREDIT" ? "+" : "-"}
                      {Math.abs(txn.amount).toLocaleString()} CCHD
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Balance: {txn.balanceAfter.toLocaleString()} CCHD
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => navigate("/accounts")}
          >
            <CreditCard className="h-4 w-4 mr-2" />
            View My Accounts
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => navigate("/fd-calculator")}
          >
            <Activity className="h-4 w-4 mr-2" />
            FD Calculator
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
