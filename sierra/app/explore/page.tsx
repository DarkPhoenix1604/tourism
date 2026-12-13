"use client"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious
} from "@/components/ui/carousel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Autoplay from "embla-carousel-autoplay"
import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs"

interface Package {
    _id: string // MongoDB document ID
    name: string
    description: string
    price: number
    images: string[]
}

type SortOption = "featured" | "price-asc" | "price-desc" | "name-asc"

function PackageSkeleton() {
    return (
        <div className="w-full flex flex-col border-b border-gray-300" aria-hidden="true">
            <div className="w-full h-[500px] animate-pulse bg-gray-200 rounded-xl" />
            <div className="w-full max-w-5xl mx-auto px-6 py-8 flex flex-col gap-4">
                <div className="h-9 w-1/3 animate-pulse bg-gray-200 rounded" />
                <div className="h-5 w-full animate-pulse bg-gray-200 rounded" />
                <div className="h-5 w-2/3 animate-pulse bg-gray-200 rounded" />
                <div className="flex justify-between items-center">
                    <div className="h-8 w-24 animate-pulse bg-gray-200 rounded" />
                    <div className="h-9 w-24 animate-pulse bg-gray-200 rounded-md" />
                </div>
            </div>
        </div>
    )
}

export default function ExplorePage() {
    const router = useRouter()
    const [tourismPackages, setTourismPackages] = useState<Package[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)
    const [search, setSearch] = useState("")
    const [maxPrice, setMaxPrice] = useState<number | null>(null)
    const [sort, setSort] = useState<SortOption>("featured")

    useEffect(() => {
        const fetchPackages = async () => {
            setLoading(true)
            setError(null)
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/explore/packages`)
                if (!res.ok) throw new Error(`Request failed with status ${res.status}`)
                const data = await res.json()
                if (!Array.isArray(data)) throw new Error("Unexpected response from server")
                setTourismPackages(data)
            } catch (err) {
                console.error("Failed to fetch packages:", err)
                setError("Failed to load packages. Please check your connection and try again.")
            } finally {
                setLoading(false)
            }
        }

        fetchPackages()
    }, [reloadKey])

    const dataMaxPrice = useMemo(
        () => tourismPackages.reduce((max, pkg) => Math.max(max, pkg.price), 0),
        [tourismPackages]
    )
    const effectiveMaxPrice = Math.min(maxPrice ?? dataMaxPrice, dataMaxPrice)

    const visiblePackages = useMemo(() => {
        const query = search.trim().toLowerCase()
        const filtered = tourismPackages.filter((pkg) => {
            const matchesSearch =
                query === "" ||
                pkg.name.toLowerCase().includes(query) ||
                pkg.description.toLowerCase().includes(query)
            return matchesSearch && pkg.price <= effectiveMaxPrice
        })

        switch (sort) {
            case "price-asc":
                return [...filtered].sort((a, b) => a.price - b.price)
            case "price-desc":
                return [...filtered].sort((a, b) => b.price - a.price)
            case "name-asc":
                return [...filtered].sort((a, b) => a.name.localeCompare(b.name))
            default:
                return filtered
        }
    }, [tourismPackages, search, effectiveMaxPrice, sort])

    const clearFilters = () => {
        setSearch("")
        setMaxPrice(null)
        setSort("featured")
    }

    const handleBuy = (pkg: Package) => {
        router.push(`/payment?pkgId=${pkg._id}`)
    }

    if (loading) {
        return (
            <div className="w-full" role="status" aria-label="Loading packages">
                <PackageSkeleton />
                <PackageSkeleton />
            </div>
        )
    }

    if (error) {
        return (
            <div className="max-w-5xl mx-auto px-6 py-16 text-center flex flex-col items-center gap-4">
                <p className="text-red-600 text-lg">{error}</p>
                <Button onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>
            </div>
        )
    }

    return (
        <div className="w-full">
            <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col gap-4 border-b border-gray-300">
                <div className="flex flex-col md:flex-row gap-4 md:items-end">
                    <div className="flex-1">
                        <label htmlFor="package-search" className="block text-sm font-medium text-gray-700 mb-1">
                            Search
                        </label>
                        <Input
                            id="package-search"
                            type="search"
                            placeholder="Search packages..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div>
                        <label htmlFor="package-max-price" className="block text-sm font-medium text-gray-700 mb-1">
                            Max price: ₹{effectiveMaxPrice.toLocaleString("en-IN")}
                        </label>
                        <input
                            id="package-max-price"
                            type="range"
                            min={0}
                            max={dataMaxPrice}
                            step={1}
                            value={effectiveMaxPrice}
                            onChange={(e) => setMaxPrice(Number(e.target.value))}
                            className="w-full md:w-48 accent-blue-600"
                        />
                    </div>
                    <div>
                        <label htmlFor="package-sort" className="block text-sm font-medium text-gray-700 mb-1">
                            Sort by
                        </label>
                        <select
                            id="package-sort"
                            value={sort}
                            onChange={(e) => setSort(e.target.value as SortOption)}
                            className="flex h-9 w-full md:w-48 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                        >
                            <option value="featured">Featured</option>
                            <option value="price-asc">Price: Low to High</option>
                            <option value="price-desc">Price: High to Low</option>
                            <option value="name-asc">Name: A–Z</option>
                        </select>
                    </div>
                </div>
                <p className="text-sm text-gray-500" aria-live="polite">
                    Showing {visiblePackages.length} of {tourismPackages.length}{" "}
                    {tourismPackages.length === 1 ? "package" : "packages"}
                </p>
            </div>

            {visiblePackages.length === 0 ? (
                <div className="max-w-5xl mx-auto px-6 py-16 text-center flex flex-col items-center gap-4">
                    <p className="text-gray-700 text-lg">No packages match your filters.</p>
                    <Button variant="outline" onClick={clearFilters}>
                        Clear filters
                    </Button>
                </div>
            ) : (
                visiblePackages.map((pkg) => (
                    <div key={pkg._id} className="w-full min-h-screen flex flex-col border-b border-gray-300">
                        <Carousel plugins={[Autoplay({ delay: 4000 })]} className="w-full">
                            <CarouselContent>
                                {pkg.images.map((url, index) => (
                                    <CarouselItem key={index}>
                                        <div className="relative w-full h-[500px]">
                                            <div className="relative w-full h-[500px]">
                                                <img
                                                    src={url}
                                                    alt={`Image ${index + 1} of ${pkg.name}`}
                                                    loading="lazy"
                                                    className="object-cover w-full h-full rounded-xl"
                                                />
                                            </div>
                                        </div>
                                    </CarouselItem>
                                ))}
                            </CarouselContent>
                            <CarouselPrevious className="left-4" />
                            <CarouselNext className="right-4" />
                        </Carousel>
                        <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col gap-4">
                            <h2 className="text-3xl font-bold">{pkg.name}</h2>
                            <p className="text-gray-700 text-lg">{pkg.description}</p>
                            <div className="flex justify-between items-center">
                                <span className="text-blue-600 text-2xl font-semibold">₹{pkg.price}</span>
                                <SignedIn>
                                    <Button onClick={() => handleBuy(pkg)}>Buy Now</Button>
                                </SignedIn>
                                <SignedOut>
                                    <SignInButton mode="modal">
                                        <Button>
                                            Buy Now
                                        </Button>
                                    </SignInButton>
                                </SignedOut>

                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    )
}
