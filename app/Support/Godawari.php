<?php

namespace App\Support;

/** The area the marketplace serves: Godawari Municipality, Lalitpur. */
class Godawari
{
    /** Ray casting test against the boundary from OpenStreetMap. */
    public static function contains(float $latitude, float $longitude): bool
    {
        static $ring;
        $ring ??= json_decode(file_get_contents(resource_path('data/godawari.json')), true)['ring'];
        $inside = false;

        for ($i = 0, $j = count($ring) - 1; $i < count($ring); $j = $i++) {
            [$xi, $yi] = $ring[$i];
            [$xj, $yj] = $ring[$j];
            if (($yi > $latitude) !== ($yj > $latitude)
                && $longitude < ($xj - $xi) * ($latitude - $yi) / ($yj - $yi) + $xi) {
                $inside = ! $inside;
            }
        }

        return $inside;
    }
}
