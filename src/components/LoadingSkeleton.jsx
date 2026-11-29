import { Box, Card, CardContent, Grid, Skeleton } from "@mui/material"

// Kerangka loading yang meniru bentuk konten aslinya, supaya halaman tidak
// melompat saat data masuk. Pilih yang paling mirip dengan konten yang dimuat.

const range = (count) => Array.from({ length: count }, (_, index) => index)

const cardSx = { borderRadius: 2, boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }

// daftar kartu orang/kegiatan/referensi (PeopleCard, EventCard, dll.)
export function ListSkeleton({ count = 5 }) {
  return (
    <Box>
      {range(count).map((index) => (
        <Card key={index} variant='outlined' sx={{ ...cardSx, mb: 1.5 }}>
          <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
            <Skeleton variant='text' width='55%' height={24} />
            <Skeleton variant='text' width='75%' height={16} />
          </CardContent>
        </Card>
      ))}
    </Box>
  )
}

// grid dua kolom kartu capaian (SumCompletionCard)
export function CardGridSkeleton({ count = 6, withProgress = true, sx }) {
  return (
    <Grid container spacing={2} sx={sx}>
      {range(count).map((index) => (
        <Grid item xs={6} key={index}>
          <Card variant='outlined' sx={{ ...cardSx, height: "100%" }}>
            <CardContent>
              <Skeleton variant='text' width='80%' />
              <Skeleton variant='text' width='50%' sx={{ mb: 1 }} />
              {withProgress ? (
                <Skeleton variant='rounded' height={10} />
              ) : (
                <Skeleton variant='rounded' width={96} height={24} />
              )}
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

function SummarySkeleton() {
  return (
    <Box sx={{ mb: 3 }}>
      <Skeleton variant='text' width={60} />
      <Skeleton variant='rounded' height={10} sx={{ mt: 1 }} />
    </Box>
  )
}

// kartu capaian yang dikelompokkan per subject
export function GroupedGridSkeleton({
  groups = 2,
  perGroup = 4,
  showSummary = false,
  withProgress = true,
}) {
  return (
    <Box pb={10}>
      {showSummary && <SummarySkeleton />}
      {range(groups).map((index) => (
        <Box key={index} sx={{ mb: 3 }}>
          <Skeleton variant='text' width={120} sx={{ mb: 1, ml: 1 }} />
          <CardGridSkeleton count={perGroup} withProgress={withProgress} />
        </Box>
      ))}
    </Box>
  )
}

// daftar materi dengan checkbox
export function ChecklistSkeleton({ showSummary = false, groups = [4, 3] }) {
  return (
    <>
      {showSummary && (
        <Box sx={{ pt: 1, pb: 1.5, mb: 2 }}>
          <Skeleton variant='text' width={60} />
          <Skeleton variant='rounded' height={10} sx={{ my: 1 }} />
          <Box sx={{ display: "flex", gap: 1 }}>
            <Skeleton variant='rounded' width={96} height={30} />
            <Box sx={{ flexGrow: 1 }} />
            <Skeleton variant='rounded' width={64} height={30} />
            <Skeleton variant='rounded' width={72} height={30} />
          </Box>
        </Box>
      )}
      {groups.map((rows, groupIndex) => (
        <Box key={groupIndex} sx={{ mb: 3 }}>
          <Skeleton variant='text' width={120} sx={{ mb: 1, ml: 1 }} />
          <Card variant='outlined' sx={cardSx}>
            <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
              <Skeleton variant='text' width={140} />
            </Box>
            {range(rows).map((rowIndex) => (
              <Box
                key={rowIndex}
                sx={{ display: "flex", alignItems: "center", px: 2, py: 1 }}
              >
                <Skeleton variant='rounded' width={20} height={20} />
                <Box sx={{ ml: 2.5, flexGrow: 1 }}>
                  <Skeleton variant='text' width='60%' />
                  <Skeleton variant='text' width='30%' height={14} />
                </Box>
              </Box>
            ))}
          </Card>
        </Box>
      ))}
    </>
  )
}

// kartu profil di bagian atas halaman detail (ProfileCard)
export function ProfileSkeleton() {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent
        sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}
      >
        <Skeleton variant='text' width='45%' height={24} />
        {["35%", "50%", "30%", "40%"].map((width) => (
          <Skeleton key={width} variant='text' width={width} height={16} />
        ))}
      </CardContent>
    </Card>
  )
}

// kumpulan chip target/halaman
export function ChipsSkeleton({ count = 12 }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {range(count).map((index) => (
        <Skeleton key={index} variant='rounded' width={48} height={24} />
      ))}
    </Box>
  )
}

// kartu informasi dengan teks di tengah (mis. detail kegiatan);
// `stats` menambah baris angka rekap, mis. Izin/Hadir/Alpa
export function DetailCardSkeleton({ stats = 0 }) {
  return (
    <Card sx={{ mb: 0.5 }}>
      <CardContent
        sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}
      >
        <Skeleton variant='text' width='60%' height={36} />
        <Skeleton variant='text' width='80%' />
        {stats > 0 && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-around",
              width: "100%",
              mt: 2,
            }}
          >
            {range(stats).map((index) => (
              <StatSkeleton key={index} />
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

// satu angka rekap beserta labelnya
export function StatSkeleton() {
  return (
    <Box
      sx={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <Skeleton variant='text' width={32} height={36} />
      <Skeleton variant='text' width={44} />
    </Box>
  )
}
