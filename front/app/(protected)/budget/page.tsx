"use client";

export default async function Budget() {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return <p>Page chargée</p>;

    // return(
    //     <div>


    //         <h1>budget</h1>
    //     </div>
    // )
}