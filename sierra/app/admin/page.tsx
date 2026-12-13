"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useUser, useAuth } from "@clerk/clerk-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Type definitions

// Empty = same origin (Express serves the frontend in production).
// Local dev: set NEXT_PUBLIC_API_URL=http://localhost:8000
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

type UserType = {
  _id: string;
  name?: string;
  email: string;
  role?: string;
};

type BookingType = {
  _id: string;
  userEmail: string;
  packageName?: string;
  paymentDate?: string;
};

const AdminDashboard = () => {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserType[]>([]);
  const [bookings, setBookings] = useState<BookingType[]>([]);
  const [form, setForm] = useState({ name: "", description: "", price: "", images: "" });

  const fetchAllUsers = useCallback(async () => {
    const res = await fetch(`${BASE_URL}/api/users`, {
      headers: { Authorization: `Bearer ${await getToken()}` },
    });
    if (!res.ok) return;
    const data: UserType[] = await res.json();
    setUsers(data);
  }, [getToken]);

  const fetchAllBookings = useCallback(async () => {
    if (!user) return;
    const res = await fetch(`${BASE_URL}/api/bookings/all`, {
      headers: { Authorization: `Bearer ${await getToken()}` },
    });
    const data: BookingType[] = await res.json();
    setBookings(data);
  }, [user, getToken]);

  useEffect(() => {
    const checkAdmin = async () => {
      const safeEmail = user?.emailAddresses?.[0]?.emailAddress;
      if (!isLoaded || !safeEmail) return;

      try {
        // /api/users is admin-only: a 200 means this user is an admin.
        const res = await fetch(`${BASE_URL}/api/users`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (res.ok) {
          const data: UserType[] = await res.json();
          setUsers(data);
          setIsAdmin(true);
          fetchAllBookings();
        }
      } catch (err) {
        console.error("Admin check failed", err);
      } finally {
        setLoading(false);
      }
    };

    checkAdmin();
  }, [isLoaded, user, fetchAllUsers, fetchAllBookings, getToken]); // ✅ fully specified deps


  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const submitNewExplore = async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/explore/packages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${await getToken()}`,
        },
        body: JSON.stringify({
          ...form,
          images: form.images.split(",").map((url) => url.trim()),
          price: parseFloat(form.price),
        }),
      });
      if (res.ok) {
        alert("Package added!");
        setForm({ name: "", description: "", price: "", images: "" });
      } else {
        alert("Failed to add package.");
      }
    } catch (err) {
      console.error("Error posting package", err);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!isAdmin) return <div className="p-6 text-red-600">Access Denied: Admins Only</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-6 grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u._id}>
                  <TableCell>{u.name || "—"}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.role || "user"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bookings</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User Email</TableHead>
                <TableHead>Package</TableHead>
                <TableHead>Payment Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((b) => (
                <TableRow key={b._id}>
                  <TableCell>{b.userEmail}</TableCell>
                  <TableCell>{b.packageName || "—"}</TableCell>
                  <TableCell>{new Date(b.paymentDate || "").toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add New Explore Package</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Name</Label>
            <Input name="name" value={form.name} onChange={handleFormChange} />
          </div>
          <div className="grid gap-2">
            <Label>Description</Label>
            <Textarea name="description" value={form.description} onChange={handleFormChange} />
          </div>
          <div className="grid gap-2">
            <Label>Price</Label>
            <Input name="price" value={form.price} onChange={handleFormChange} type="number" />
          </div>
          <div className="grid gap-2">
            <Label>Image URLs (comma-separated)</Label>
            <Input name="images" value={form.images} onChange={handleFormChange} />
          </div>
          <Button onClick={submitNewExplore}>Submit</Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
