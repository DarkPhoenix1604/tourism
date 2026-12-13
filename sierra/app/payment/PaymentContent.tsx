"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { CalendarIcon, X } from "lucide-react" // or use any calendar icon
import { cn } from "@/lib/utils" // optional, for class merging
import { Input } from "@/components/ui/input"
import { useUser, useAuth } from "@clerk/nextjs"


interface Package {
  _id: string
  name: string
  price: number
}
interface RazorpayPaymentResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

export default function PaymentContent() {
  const [numPeople, setNumPeople] = useState<number>(1)
  const [paymentMethod, setPaymentMethod] = useState("upi")
  const searchParams = useSearchParams()
  const pkgId = searchParams.get("pkgId") || ""
  const [pkg, setPkg] = useState<Package | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [banner, setBanner] = useState<{ type: "success" | "error"; message: string } | null>(null)
  const { user } = useUser()
  const { getToken } = useAuth()
  const userEmail = user?.emailAddresses?.[0]?.emailAddress || ""

  useEffect(() => {
    if (banner?.type !== "error") return
    const timer = setTimeout(() => setBanner(null), 6000)
    return () => clearTimeout(timer)
  }, [banner])

  const handleBookingSubmit = async () => {
    if (!pkg || !selectedDate || numPeople < 1) return;
    setBanner(null)

    try {
      const token = await getToken();
      // Step 1: Create Razorpay order via backend (amount computed server-side)
      const orderRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packageId: pkg._id, numPeople }),
      });

      const orderData = await orderRes.json();

      if (!orderData.id) throw new Error("Order creation failed");

      // Step 2: Launch Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!, // set in .env.local
        amount: orderData.amount,
        currency: "INR",
        name: "Sierra Travel",
        description: `Booking for ${pkg.name}`,
        order_id: orderData.id,
        prefill: {
          email: userEmail,
        },
        handler: async function (response: RazorpayPaymentResponse) {
          try {
            // Step 3: Save booking to DB
            const bookingData = {
              invoiceId: pkg._id,
              packageName: pkg.name,
              paymentMethod,
              paymentAmount: total,
              bookingDate: selectedDate,
              paymentDate: new Date(),
              numPeople,
              userEmail,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            };

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/bookings`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${await getToken()}`,
              },
              body: JSON.stringify(bookingData),
            });

            if (!res.ok) throw new Error("Booking failed after payment");
            setBanner({ type: "success", message: "Booking successful!" });
          } catch (err) {
            console.error("Booking failed after payment:", err);
            setBanner({
              type: "error",
              message:
                "Payment succeeded, but we couldn't save your booking. Please contact support before paying again.",
            });
          }
        },
        theme: {
          color: "#6366f1",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (err) {
      console.error("Payment failed:", err);
      setBanner({ type: "error", message: "Payment or booking failed. Please try again." });
    }
  };


  useEffect(() => {
    const fetchPackage = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/explore/packages/${pkgId}`)
        if (!res.ok) throw new Error("Invalid response")
        const data = await res.json()
        setPkg(data)
      } catch (err) {
        console.error("Failed to fetch package:", err)
      } finally {
        setLoading(false)
      }
    }

    if (pkgId) fetchPackage()
  }, [pkgId])
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script); // Clean up
    };
  }, []);


  if (loading) return <div className="p-6 text-center">Loading...</div>
  if (!pkg) return <div className="p-6 text-center text-red-600">Invalid package selected.</div>

  const basePrice = pkg.price * numPeople
  const tax = Math.round(basePrice * 0.18)
  const total = basePrice + tax

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={cn(
            "mb-6 flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm",
            banner.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          )}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setBanner(null)}
            className="shrink-0 rounded-md p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">Select Travel Date:</h3>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-[280px] justify-start text-left font-normal",
                !selectedDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              disabled={(date) => date < new Date()}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>
      {selectedDate && (
        <div className="mb-6 mt-4">
          <h3 className="text-lg font-semibold mb-2">Number of People Going:</h3>
          <Input
            type="number"
            min={1}
            max={29}
            placeholder="Enter number of people"
            value={numPeople || ""}
            onChange={(e) => {
              const value = parseInt(e.target.value)
              if (!isNaN(value)) {
                setNumPeople(Math.min(value, 29))
              } else {
                setNumPeople(0)
              }
            }}
            className="w-[200px]"
          />
        </div>
      )}
      <h1 className="text-3xl font-bold mb-6">Payment Summary</h1>

      <div className="bg-white shadow-md rounded-xl p-6 mb-6 border">
        <h2 className="text-xl font-semibold mb-2">{pkg.name}</h2>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>Base Price (₹{pkg.price} × {numPeople}): ₹{basePrice}</li>
          <li>GST (18%): ₹{tax}</li>
          <li className="font-semibold text-blue-700">Total: ₹{total}</li>
        </ul>
      </div>



      <h3 className="text-lg font-semibold mb-2">Choose Payment Method:</h3>
      <RadioGroup
        value={paymentMethod}
        onValueChange={setPaymentMethod}
        className="space-y-2 mb-6"
      >
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="upi" id="upi" />
          <Label htmlFor="upi">UPI</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="card" id="card" />
          <Label htmlFor="card">Credit / Debit Card</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="paylater" id="paylater" />
          <Label htmlFor="paylater">Pay Later</Label>
        </div>
      </RadioGroup>

      <Button
        className="w-full"
        disabled={!selectedDate || numPeople < 1}
        onClick={handleBookingSubmit}
      >
        Proceed to Pay ₹{total}
      </Button>

    </div>
  )
}
